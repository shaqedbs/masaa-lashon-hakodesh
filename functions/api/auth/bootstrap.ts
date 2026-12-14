import { createSession } from '../_lib/auth';
import { generateId, hashSecret, timingSafeEqualString } from '../_lib/crypto';
import { buildSessionCookie, errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import type { PagesFunctionHandler } from '../_lib/types';

interface BootstrapPayload {
  email?: string;
  displayName?: string;
  password?: string;
  bootstrapSecret?: string;
  schoolName?: string;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const expectedSecret = env.BOOTSTRAP_SECRET?.trim();
  if (!expectedSecret) {
    return errorResponse(
      'משתנה הסביבה BOOTSTRAP_SECRET לא הוגדר בשרת Cloudflare.',
      503,
      'BOOTSTRAP_NOT_CONFIGURED'
    );
  }

  const parsed = await readJsonBody<BootstrapPayload>(request, 16 * 1024);
  if (!parsed.ok) return parsed.response;

  const providedSecret = (
    request.headers.get('X-Bootstrap-Secret') ||
    parsed.data.bootstrapSecret ||
    ''
  ).trim();

  if (!providedSecret || !timingSafeEqualString(providedSecret, expectedSecret)) {
    return errorResponse('קוד ההתקנה הראשונית (BOOTSTRAP_SECRET) שגוי.', 403, 'INVALID_BOOTSTRAP_SECRET');
  }

  const existing = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>();
  if ((existing?.cnt ?? 0) > 0) {
    return errorResponse(
      'המערכת כבר אותחלה וקיים בה מנהל ראשי. לא ניתן להפעיל Bootstrap פעם נוספת.',
      409,
      'ALREADY_INITIALIZED'
    );
  }

  const email = (parsed.data.email || '').trim().toLowerCase();
  const displayName = (parsed.data.displayName || '').trim();
  const password = parsed.data.password || '';
  const schoolName = (parsed.data.schoolName || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse('נא להזין כתובת מייל תקינה.', 400, 'INVALID_EMAIL');
  }
  if (displayName.length < 2 || displayName.length > 80) {
    return errorResponse('נא להזין שם תצוגה תקין (2–80 תווים).', 400, 'INVALID_NAME');
  }
  if (password.length < 8) {
    return errorResponse('הסיסמה חייבת להכיל לפחות 8 תווים.', 400, 'WEAK_PASSWORD');
  }

  const schoolId = 'school-default';
  if (schoolName.length >= 2 && schoolName.length <= 100) {
    await env.DB.prepare(
      `INSERT INTO schools (id, name, stream)
       VALUES (?, ?, 'תתמ"ד')
       ON CONFLICT(id) DO UPDATE SET name = excluded.name`
    )
      .bind(schoolId, schoolName)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO schools (id, name, stream)
       VALUES (?, 'מסע בארץ לשון הקודש', 'תתמ"ד')`
    )
      .bind(schoolId)
      .run();
  }

  const userId = generateId('usr');
  const { hash, salt } = await hashSecret(password);

  await env.DB.prepare(
    `INSERT INTO users (id, school_id, email, display_name, role, staff_specialty, password_hash, password_salt, is_active)
     VALUES (?, ?, ?, ?, 'super_admin', 'admin', ?, ?, 1)`
  )
    .bind(userId, schoolId, email, displayName, hash, salt)
    .run();

  const { rawToken, maxAgeSeconds } = await createSession(env.DB, {
    subjectType: 'staff',
    subjectId: userId,
    role: 'super_admin',
  });

  return jsonResponse(
    {
      ok: true,
      user: {
        subjectType: 'staff',
        subjectId: userId,
        role: 'super_admin',
        displayName,
        email,
        schoolId,
        staffSpecialty: 'admin',
      },
    },
    201,
    { 'Set-Cookie': buildSessionCookie(rawToken, maxAgeSeconds) }
  );
};
