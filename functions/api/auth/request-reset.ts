import { getAuthenticatedSession } from '../_lib/auth';
import { generateRandomToken, sha256Hex } from '../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import { canCreateStaffWithRole } from '../_lib/rbac';
import type { PagesFunctionHandler, StaffRole } from '../_lib/types';

interface RequestResetPayload {
  email?: string;
}

const RESET_TTL_MINUTES = 30;

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const parsed = await readJsonBody<RequestResetPayload>(request, 4 * 1024);
  if (!parsed.ok) return parsed.response;

  const email = (parsed.data.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse('נא להזין כתובת מייל תקינה.', 400, 'INVALID_EMAIL');
  }

  const actor = await getAuthenticatedSession(env.DB, request);
  const targetUser = await env.DB.prepare(
    `SELECT id, email, display_name, role, is_active FROM users WHERE email = ?`
  )
    .bind(email)
    .first<{
      id: string;
      email: string;
      display_name: string;
      role: StaffRole;
      is_active: number;
    }>();

  // Always avoid leaking user existence to unauthenticated callers
  if (!targetUser || targetUser.is_active !== 1) {
    if (actor && (actor.role === 'super_admin' || actor.role === 'school_admin')) {
      return errorResponse('לא נמצא משתמש צוות פעיל עם כתובת מייל זו.', 404, 'USER_NOT_FOUND');
    }
    return jsonResponse({
      ok: true,
      delivery: env.RESEND_API_KEY ? 'email' : 'contact_admin',
      message: env.RESEND_API_KEY
        ? 'אם כתובת המייל קיימת במערכת, נשלח אליה קישור לשחזור סיסמה.'
        : 'שליחת מיילים אוטומטית אינה מוגדרת בשרת. יש לפנות למנהל המערכת להנפקת קישור שחזור חד-פעמי.',
    });
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000).toISOString();

  await env.DB.prepare(
    `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at)
     VALUES (?, ?, ?)`
  )
    .bind(tokenHash, targetUser.id, expiresAt)
    .run();

  const origin = (env.APP_ORIGIN || new URL(request.url).origin).replace(/\/+$/, '');
  const resetPath = `/?resetToken=${encodeURIComponent(rawToken)}`;
  const resetUrl = `${origin}${resetPath}`;

  if (env.RESEND_API_KEY) {
    const fromEmail = env.RESEND_FROM_EMAIL || 'noreply@resend.dev';
    const mailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [targetUser.email],
        subject: 'שחזור סיסמה — מסע בארץ לשון הקודש',
        html:
          `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.6;">` +
          `<h2>שלום ${targetUser.display_name},</h2>` +
          `<p>התקבלה בקשה לשחזור הסיסמה שלך במערכת "מסע בארץ לשון הקודש".</p>` +
          `<p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#0F766E;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">איפוס סיסמה</a></p>` +
          `<p>הקישור תקף ל-${RESET_TTL_MINUTES} דקות ולשימוש חד-פעמי בלבד.</p>` +
          `</div>`,
      }),
    });

    if (!mailRes.ok) {
      return errorResponse(
        'אירעה שגיאה בשליחת מייל השחזור. יש לפנות למנהל המערכת.',
        502,
        'EMAIL_DELIVERY_FAILED'
      );
    }

    return jsonResponse({
      ok: true,
      delivery: 'email',
      message: 'אם כתובת המייל קיימת במערכת, נשלח אליה קישור לשחזור סיסמה.',
    });
  }

  // No RESEND_API_KEY configured:
  // Only an authorized admin (super_admin, or school_admin resetting a teacher) receives the one-time link directly.
  const canAdminIssueLink =
    actor !== null &&
    actor.subjectType === 'staff' &&
    (actor.role === 'super_admin' || canCreateStaffWithRole(actor.role, targetUser.role));

  if (canAdminIssueLink) {
    return jsonResponse({
      ok: true,
      delivery: 'manual_admin',
      resetPath,
      resetUrl,
      expiresAt,
      message: `נוצר קישור שחזור חד-פעמי התקף ל-${RESET_TTL_MINUTES} דקות עבור ${targetUser.display_name}.`,
    });
  }

  return jsonResponse({
    ok: true,
    delivery: 'contact_admin',
    message:
      'שליחת מייל אוטומטית אינה מופעלת כרגע בשרת. יש לפנות למנהל המערכת להנפקת קישור שחזור חד-פעמי.',
  });
};
