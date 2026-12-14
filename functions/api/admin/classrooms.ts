import { generateId } from '../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import {
  ADMIN_ROLES,
  ALL_STAFF_ROLES,
  canAccessStudentRecord,
  getTeacherScope,
  requireAuth,
} from '../_lib/rbac';
import type {
  GenderTrack,
  PagesFunctionHandler,
  PinType,
  StudentGender,
} from '../_lib/types';

interface ClassroomRow {
  id: string;
  school_id: string;
  name: string;
  grade_label: string;
  gender_track: GenderTrack;
  join_code: string;
  chumash: string;
  teacher_id: string | null;
  created_at: string;
}

interface StudentRow {
  id: string;
  classroom_id: string;
  display_name: string;
  gender: StudentGender;
  pin_type: PinType;
  state_json: string;
  updated_at: string;
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ALL_STAFF_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const teacherScope =
    user.role === 'teacher' ? await getTeacherScope(env.DB, user.subjectId) : undefined;

  const classroomsRes = await env.DB.prepare(
    `SELECT id, school_id, name, grade_label, gender_track, join_code, chumash, teacher_id, created_at
     FROM classrooms
     WHERE school_id = ?
     ORDER BY grade_label ASC, name ASC`
  )
    .bind(user.schoolId)
    .all<ClassroomRow>();

  const allClassrooms = classroomsRes.results || [];
  const visibleClassrooms =
    user.role === 'teacher'
      ? allClassrooms.filter((c) => teacherScope!.classroomIds.has(c.id))
      : allClassrooms;

  if (visibleClassrooms.length === 0) {
    return jsonResponse({ classrooms: [], students: [] });
  }

  const studentsRes = await env.DB.prepare(
    `SELECT s.id, s.classroom_id, s.display_name, s.gender, s.pin_type, s.state_json, s.updated_at
     FROM students s
     INNER JOIN classrooms c ON c.id = s.classroom_id
     WHERE c.school_id = ?
     ORDER BY s.display_name ASC`
  )
    .bind(user.schoolId)
    .all<StudentRow>();

  const visibleClassIds = new Set(visibleClassrooms.map((c) => c.id));
  const visibleStudents = (studentsRes.results || [])
    .filter((s) => {
      if (!visibleClassIds.has(s.classroom_id)) return false;
      return canAccessStudentRecord(user, s.id, s.classroom_id, teacherScope);
    })
    .map((s) => {
      let state: Record<string, unknown> = {};
      try {
        state = JSON.parse(s.state_json || '{}') as Record<string, unknown>;
      } catch {
        state = {};
      }
      return {
        id: s.id,
        classroomId: s.classroom_id,
        displayName: s.display_name,
        gender: s.gender,
        pinType: s.pin_type,
        state,
        updatedAt: s.updated_at,
      };
    });

  return jsonResponse({
    classrooms: visibleClassrooms.map((c) => ({
      id: c.id,
      schoolId: c.school_id,
      name: c.name,
      gradeLabel: c.grade_label,
      genderTrack: c.gender_track,
      joinCode: c.join_code,
      chumash: c.chumash,
      teacherId: c.teacher_id,
      createdAt: c.created_at,
    })),
    students: visibleStudents,
  });
};

interface CreateClassroomPayload {
  name?: string;
  gradeLabel?: string;
  genderTrack?: GenderTrack;
  joinCode?: string;
  chumash?: string;
  teacherId?: string | null;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ADMIN_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const parsed = await readJsonBody<CreateClassroomPayload>(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;

  const name = (parsed.data.name || '').trim();
  const gradeLabel = (parsed.data.gradeLabel || '').trim();
  const genderTrack: GenderTrack =
    parsed.data.genderTrack === 'girls' || parsed.data.genderTrack === 'mixed'
      ? parsed.data.genderTrack
      : 'boys';
  const joinCode = (parsed.data.joinCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const chumash = (parsed.data.chumash || 'שמות').trim();
  const teacherId = parsed.data.teacherId?.trim() || null;

  if (name.length < 2 || name.length > 60) {
    return errorResponse('נא להזין שם כיתה תקין (2–60 תווים).', 400, 'INVALID_CLASSROOM_NAME');
  }
  if (!gradeLabel || gradeLabel.length > 20) {
    return errorResponse('נא להזין שכבה (למשל ב׳ או ד׳).', 400, 'INVALID_GRADE_LABEL');
  }
  if (joinCode.length < 3 || joinCode.length > 16) {
    return errorResponse('קוד הצטרפות לכיתה חייב להכיל 3–16 תווים (אותיות אנגליות או ספרות).', 400, 'INVALID_JOIN_CODE');
  }

  const dup = await env.DB.prepare(`SELECT id FROM classrooms WHERE UPPER(join_code) = ?`)
    .bind(joinCode)
    .first<{ id: string }>();
  if (dup) {
    return errorResponse('קוד הכיתה כבר קיים במערכת. בחרו קוד אחר.', 409, 'DUPLICATE_JOIN_CODE');
  }

  if (teacherId) {
    const teacher = await env.DB.prepare(`SELECT id FROM users WHERE id = ? AND is_active = 1`)
      .bind(teacherId)
      .first<{ id: string }>();
    if (!teacher) {
      return errorResponse('המורה המשויך לא נמצא במערכת.', 400, 'TEACHER_NOT_FOUND');
    }
  }

  const id = generateId('cls');
  await env.DB.prepare(
    `INSERT INTO classrooms (id, school_id, name, grade_label, gender_track, join_code, chumash, teacher_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, user.schoolId, name, gradeLabel, genderTrack, joinCode, chumash, teacherId)
    .run();

  if (teacherId) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO teacher_classroom_access (user_id, classroom_id, student_ids_json)
       VALUES (?, ?, NULL)`
    )
      .bind(teacherId, id)
      .run();
  }

  return jsonResponse(
    {
      ok: true,
      classroom: {
        id,
        schoolId: user.schoolId,
        name,
        gradeLabel,
        genderTrack,
        joinCode,
        chumash,
        teacherId,
      },
    },
    201
  );
};
