import { getAuthenticatedSession } from '../_lib/auth';
import { jsonResponse } from '../_lib/http';
import type { PagesFunctionHandler, PinType, StudentGender } from '../_lib/types';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>();
  const initialized = (countRow?.cnt ?? 0) > 0;

  const school = await env.DB.prepare(`SELECT id, name, stream FROM schools LIMIT 1`).first<{
    id: string;
    name: string;
    stream: string;
  }>();

  const user = await getAuthenticatedSession(env.DB, request);
  if (!user) {
    return jsonResponse({
      authenticated: false,
      initialized,
      school: school || { id: 'school-default', name: 'מסע בארץ לשון הקודש', stream: 'תתמ"ד' },
    });
  }

  if (user.subjectType === 'student') {
    const stuRow = await env.DB.prepare(
      `SELECT s.id, s.classroom_id, s.display_name, s.gender, s.pin_type, s.state_json, s.updated_at,
              c.name AS classroom_name, c.grade_label, c.join_code, c.chumash, c.gender_track
       FROM students s
       INNER JOIN classrooms c ON c.id = s.classroom_id
       WHERE s.id = ?`
    )
      .bind(user.subjectId)
      .first<{
        id: string;
        classroom_id: string;
        display_name: string;
        gender: StudentGender;
        pin_type: PinType;
        state_json: string;
        updated_at: string;
        classroom_name: string;
        grade_label: string;
        join_code: string;
        chumash: string;
        gender_track: 'boys' | 'girls' | 'mixed';
      }>();

    let state: Record<string, unknown> = {};
    try {
      state = JSON.parse(stuRow?.state_json || '{}') as Record<string, unknown>;
    } catch {
      state = {};
    }

    return jsonResponse({
      authenticated: true,
      initialized,
      school: school || { id: user.schoolId, name: 'מסע בארץ לשון הקודש', stream: 'תתמ"ד' },
      user,
      classroom: stuRow
        ? {
            id: stuRow.classroom_id,
            name: stuRow.classroom_name,
            gradeLabel: stuRow.grade_label,
            joinCode: stuRow.join_code,
            chumash: stuRow.chumash,
            genderTrack: stuRow.gender_track,
          }
        : undefined,
      student: stuRow
        ? {
            id: stuRow.id,
            classroomId: stuRow.classroom_id,
            displayName: stuRow.display_name,
            gender: stuRow.gender,
            pinType: stuRow.pin_type,
            state,
            updatedAt: stuRow.updated_at,
          }
        : undefined,
    });
  }

  return jsonResponse({
    authenticated: true,
    initialized,
    school: school || { id: user.schoolId, name: 'מסע בארץ לשון הקודש', stream: 'תתמ"ד' },
    user,
  });
};
