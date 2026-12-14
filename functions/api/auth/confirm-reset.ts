import { revokeAllSessionsForSubject } from '../_lib/auth';
import { hashSecret, sha256Hex } from '../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import type { PagesFunctionHandler } from '../_lib/types';

interface ConfirmResetPayload {
  token?: string;
  newPassword?: string;
}

interface ResetTokenRow {
  token_hash: string;
  user_id: string;
  expires_at: string;
  used_at: string | null;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const parsed = await readJsonBody<ConfirmResetPayload>(request, 8 * 1024);
  if (!parsed.ok) return parsed.response;

  const token = (parsed.data.token || '').trim();
  const newPassword = parsed.data.newPassword || '';

  if (!token) {
    return errorResponse('חסר טוקן שחזור סיסמה.', 400, 'MISSING_TOKEN');
  }
  if (newPassword.length < 8) {
    return errorResponse('הסיסמה החדשה חייבת להכיל לפחות 8 תווים.', 400, 'WEAK_PASSWORD');
  }

  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT token_hash, user_id, expires_at, used_at
     FROM password_reset_tokens
     WHERE token_hash = ?`
  )
    .bind(tokenHash)
    .first<ResetTokenRow>();

  if (!row || row.used_at !== null || Date.parse(row.expires_at) <= Date.now()) {
    return errorResponse('קישור השחזור אינו תקף או שפג תוקפו.', 400, 'INVALID_OR_EXPIRED_TOKEN');
  }

  const { hash, salt } = await hashSecret(newPassword);
  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(
      `UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?`
    ).bind(hash, salt, row.user_id),
    env.DB.prepare(
      `UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?`
    ).bind(nowIso, tokenHash),
  ]);

  await revokeAllSessionsForSubject(env.DB, 'staff', row.user_id);

  return jsonResponse({
    ok: true,
    message: 'הסיסמה עודכנה בהצלחה. כעת ניתן להתחבר עם הסיסמה החדשה.',
  });
};
