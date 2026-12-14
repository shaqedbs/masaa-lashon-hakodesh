import { createSession } from '../_lib/auth';
import { verifySecret } from '../_lib/crypto';
import { buildSessionCookie, errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import type { PagesFunctionHandler, PinType, StudentGender } from '../_lib/types';

interface StudentLoginPayload {
  joinCode?: string;
  studentId?: string;
  pin?: string;
}

interface StudentLoginRow {
  id: string;
  classroom_id: string;
  display_name: string;
  gender: StudentGender;
  pin_type: PinType;
  pin_hash: string;
  pin_salt: string;
  state_json: string;
  updated_at: string;
  school_id: string;
  join_code: string;
  grade_label: string;
  classroom_name: string;
  chumash: string;
  gender_track: 'boys' | 'girls' | 'mixed';
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const parsed = await readJsonBody<StudentLoginPayload>(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;

  const joinCode = (parsed.data.joinCode || '').trim().toUpperCase();
  const studentId = (parsed.data.studentId || '').trim();
  const pin = (parsed.data.pin || '').trim();

  if (!joinCode || !studentId || !pin) {
    return errorResponse('נא להזין קוד כיתה, לבחור שם ולהקליד את הקוד האישי.', 400, 'MISSING_CREDENTIALS');
  }

  const row = await env.DB.prepare(
    `SELECT s.id, s.classroom_id, s.display_name, s.gender, s.pin_type, s.pin_hash, s.pin_salt, s.state_json, s.updated_at,
            c.school_id, c.join_code, c.grade_label, c.name AS classroom_name, c.chumash, c.gender_track
     FROM students s
     INNER JOIN classrooms c ON c.id = s.classroom_id
     WHERE s.id = ? AND UPPER(c.join_code) = ?`
  )
    .bind(studentId, joinCode)
    .first<StudentLoginRow>();

  if (!row) {
    return errorResponse('קוד הכניסה אינו תואם — נסו שוב או פנו למורה.', 401, 'INVALID_PIN');
  }

  const valid = await verifySecret(pin, row.pin_hash, row.pin_salt);
  if (!valid) {
    return errorResponse('קוד הכניסה אינו תואם — נסו שוב או פנו למורה.', 401, 'INVALID_PIN');
  }

  const { rawToken, maxAgeSeconds } = await createSession(env.DB, {
    subjectType: 'student',
    subjectId: row.id,
    role: 'student',
  });

  let state: Record<string, unknown> = {};
  try {
    state = JSON.parse(row.state_json || '{}') as Record<string, unknown>;
  } catch {
    state = {};
  }

  return jsonResponse(
    {
      ok: true,
      user: {
        subjectType: 'student',
        subjectId: row.id,
        role: 'student',
        displayName: row.display_name,
        schoolId: row.school_id,
        classroomId: row.classroom_id,
        gender: row.gender,
      },
      classroom: {
        id: row.classroom_id,
        name: row.classroom_name,
        gradeLabel: row.grade_label,
        joinCode: row.join_code,
        chumash: row.chumash,
        genderTrack: row.gender_track,
      },
      student: {
        id: row.id,
        classroomId: row.classroom_id,
        displayName: row.display_name,
        gender: row.gender,
        pinType: row.pin_type,
        state,
        updatedAt: row.updated_at,
      },
    },
    200,
    { 'Set-Cookie': buildSessionCookie(rawToken, maxAgeSeconds) }
  );
};
