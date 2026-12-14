import { errorResponse, jsonResponse } from '../_lib/http';
import type { GenderTrack, PagesFunctionHandler, PinType, StudentGender } from '../_lib/types';

interface ClassroomRow {
  id: string;
  name: string;
  grade_label: string;
  gender_track: GenderTrack;
  join_code: string;
  chumash: string;
}

interface RosterStudentRow {
  id: string;
  display_name: string;
  gender: StudentGender;
  pin_type: PinType;
  state_json: string;
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const url = new URL(request.url);
  const code = (url.searchParams.get('code') || '').trim().toUpperCase();

  if (!code || code.length < 2 || code.length > 24) {
    return errorResponse('נא להזין קוד כיתה תקין.', 400, 'INVALID_JOIN_CODE');
  }

  const classroom = await env.DB.prepare(
    `SELECT id, name, grade_label, gender_track, join_code, chumash
     FROM classrooms
     WHERE UPPER(join_code) = ?`
  )
    .bind(code)
    .first<ClassroomRow>();

  if (!classroom) {
    return errorResponse('לא נמצאה כיתה עם הקוד שהוזן.', 404, 'CLASSROOM_NOT_FOUND');
  }

  const studentsRes = await env.DB.prepare(
    `SELECT id, display_name, gender, pin_type, state_json
     FROM students
     WHERE classroom_id = ?
     ORDER BY display_name ASC`
  )
    .bind(classroom.id)
    .all<RosterStudentRow>();

  // Return ONLY safe kid-login display fields (first name + initial, gender, pinType, avatar visual) — never secrets or progress details
  const students = (studentsRes.results || []).map((row) => {
    let avatar: unknown = undefined;
    try {
      const parsed = JSON.parse(row.state_json || '{}') as { avatar?: unknown };
      avatar = parsed.avatar;
    } catch {
      avatar = undefined;
    }
    return {
      id: row.id,
      displayName: row.display_name,
      gender: row.gender,
      pinType: row.pin_type,
      avatar,
    };
  });

  return jsonResponse({
    classroom: {
      id: classroom.id,
      name: classroom.name,
      gradeLabel: classroom.grade_label,
      genderTrack: classroom.gender_track,
      joinCode: classroom.join_code,
      chumash: classroom.chumash,
    },
    students,
  });
};
