import { createSession } from '../_lib/auth';
import { verifySecret } from '../_lib/crypto';
import { buildSessionCookie, errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import type { PagesFunctionHandler, StaffRole, StaffSpecialty } from '../_lib/types';

interface StaffLoginPayload {
  email?: string;
  password?: string;
}

interface StaffUserRow {
  id: string;
  school_id: string;
  email: string;
  display_name: string;
  role: StaffRole;
  staff_specialty: StaffSpecialty;
  password_hash: string;
  password_salt: string;
  is_active: number;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const parsed = await readJsonBody<StaffLoginPayload>(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;

  const email = (parsed.data.email || '').trim().toLowerCase();
  const password = parsed.data.password || '';

  if (!email || !password) {
    return errorResponse('נא להזין מייל וסיסמה.', 400, 'MISSING_CREDENTIALS');
  }

  const user = await env.DB.prepare(
    `SELECT id, school_id, email, display_name, role, staff_specialty, password_hash, password_salt, is_active
     FROM users
     WHERE email = ?`
  )
    .bind(email)
    .first<StaffUserRow>();

  if (!user || user.is_active !== 1) {
    return errorResponse('כתובת המייל או הסיסמה שגויים.', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await verifySecret(password, user.password_hash, user.password_salt);
  if (!valid) {
    return errorResponse('כתובת המייל או הסיסמה שגויים.', 401, 'INVALID_CREDENTIALS');
  }

  const { rawToken, maxAgeSeconds } = await createSession(env.DB, {
    subjectType: 'staff',
    subjectId: user.id,
    role: user.role,
  });

  return jsonResponse(
    {
      ok: true,
      user: {
        subjectType: 'staff',
        subjectId: user.id,
        role: user.role,
        displayName: user.display_name,
        email: user.email,
        schoolId: user.school_id,
        staffSpecialty: user.staff_specialty,
      },
    },
    200,
    { 'Set-Cookie': buildSessionCookie(rawToken, maxAgeSeconds) }
  );
};
