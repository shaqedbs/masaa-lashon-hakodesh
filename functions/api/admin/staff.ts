import { generateId, hashSecret } from '../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import { ADMIN_ROLES, canCreateStaffWithRole, requireAuth } from '../_lib/rbac';
import type { PagesFunctionHandler, StaffRole, StaffSpecialty } from '../_lib/types';

interface StaffRow {
  id: string;
  school_id: string;
  email: string;
  display_name: string;
  role: StaffRole;
  staff_specialty: StaffSpecialty;
  is_active: number;
  created_at: string;
}

interface AccessRow {
  user_id: string;
  classroom_id: string;
  student_ids_json: string | null;
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ADMIN_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const staffRes = await env.DB.prepare(
    `SELECT id, school_id, email, display_name, role, staff_specialty, is_active, created_at
     FROM users
     WHERE school_id = ?
     ORDER BY created_at ASC`
  )
    .bind(user.schoolId)
    .all<StaffRow>();

  const accessRes = await env.DB.prepare(
    `SELECT tca.user_id, tca.classroom_id, tca.student_ids_json
     FROM teacher_classroom_access tca
     INNER JOIN users u ON u.id = tca.user_id
     WHERE u.school_id = ?`
  )
    .bind(user.schoolId)
    .all<AccessRow>();

  const accessByUser = new Map<string, Array<{ classroomId: string; studentIds: string[] | null }>>();
  for (const row of accessRes.results || []) {
    const list = accessByUser.get(row.user_id) || [];
    let studentIds: string[] | null = null;
    if (row.student_ids_json) {
      try {
        const parsed = JSON.parse(row.student_ids_json);
        if (Array.isArray(parsed)) studentIds = parsed.filter((x): x is string => typeof x === 'string');
      } catch {
        studentIds = null;
      }
    }
    list.push({ classroomId: row.classroom_id, studentIds });
    accessByUser.set(row.user_id, list);
  }

  return jsonResponse({
    staff: (staffRes.results || []).map((u) => ({
      id: u.id,
      schoolId: u.school_id,
      email: u.email,
      displayName: u.display_name,
      role: u.role,
      staffSpecialty: u.staff_specialty,
      isActive: u.is_active === 1,
      createdAt: u.created_at,
      classroomAccess: accessByUser.get(u.id) || [],
    })),
  });
};

interface CreateStaffPayload {
  email?: string;
  displayName?: string;
  role?: StaffRole;
  staffSpecialty?: StaffSpecialty;
  password?: string;
  classroomIds?: string[];
  studentIdsByClassroom?: Record<string, string[]>;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ADMIN_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const parsed = await readJsonBody<CreateStaffPayload>(request, 16 * 1024);
  if (!parsed.ok) return parsed.response;

  const email = (parsed.data.email || '').trim().toLowerCase();
  const displayName = (parsed.data.displayName || '').trim();
  const role: StaffRole =
    parsed.data.role === 'super_admin' || parsed.data.role === 'school_admin'
      ? parsed.data.role
      : 'teacher';
  const staffSpecialty: StaffSpecialty =
    parsed.data.staffSpecialty === 'ulpan' || parsed.data.staffSpecialty === 'admin'
      ? parsed.data.staffSpecialty
      : role === 'teacher'
        ? 'homeroom'
        : 'admin';
  const password = parsed.data.password || '';

  if (!canCreateStaffWithRole(user.role, role)) {
    return errorResponse('אין לך הרשאה ליצור משתמש צוות בדרגה זו.', 403, 'FORBIDDEN_ROLE');
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse('נא להזין כתובת מייל תקינה.', 400, 'INVALID_EMAIL');
  }
  if (displayName.length < 2 || displayName.length > 80) {
    return errorResponse('נא להזין שם תצוגה תקין.', 400, 'INVALID_NAME');
  }
  if (password.length < 8) {
    return errorResponse('הסיסמה חייבת להכיל לפחות 8 תווים.', 400, 'WEAK_PASSWORD');
  }

  const existing = await env.DB.prepare(`SELECT id FROM users WHERE email = ?`)
    .bind(email)
    .first<{ id: string }>();
  if (existing) {
    return errorResponse('כתובת המייל כבר רשומה במערכת.', 409, 'DUPLICATE_EMAIL');
  }

  const userId = generateId('usr');
  const { hash, salt } = await hashSecret(password);

  await env.DB.prepare(
    `INSERT INTO users (id, school_id, email, display_name, role, staff_specialty, password_hash, password_salt, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  )
    .bind(userId, user.schoolId, email, displayName, role, staffSpecialty, hash, salt)
    .run();

  const classroomIds = Array.isArray(parsed.data.classroomIds)
    ? parsed.data.classroomIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];

  for (const cid of classroomIds) {
    const restricted = parsed.data.studentIdsByClassroom?.[cid];
    const studentIdsJson =
      Array.isArray(restricted) && restricted.length > 0 ? JSON.stringify(restricted) : null;
    await env.DB.prepare(
      `INSERT OR REPLACE INTO teacher_classroom_access (user_id, classroom_id, student_ids_json)
       VALUES (?, ?, ?)`
    )
      .bind(userId, cid, studentIdsJson)
      .run();
  }

  return jsonResponse(
    {
      ok: true,
      user: {
        id: userId,
        schoolId: user.schoolId,
        email,
        displayName,
        role,
        staffSpecialty,
        isActive: true,
        classroomIds,
      },
    },
    201
  );
};
