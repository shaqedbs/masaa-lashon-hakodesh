import { revokeAllSessionsForSubject } from '../../_lib/auth';
import { hashSecret } from '../../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../../_lib/http';
import { ALL_STAFF_ROLES, canAccessStudentRecord, getTeacherScope, requireAuth } from '../../_lib/rbac';
import type { PagesFunctionHandler, PinType } from '../../_lib/types';

interface ResetPinPayload {
  studentId?: string;
  newPin?: string;
  pinType?: PinType;
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ALL_STAFF_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const parsed = await readJsonBody<ResetPinPayload>(request, 4 * 1024);
  if (!parsed.ok) return parsed.response;

  const studentId = (parsed.data.studentId || '').trim();
  const newPin = (parsed.data.newPin || '').trim();
  const pinType: PinType = parsed.data.pinType === 'symbols' ? 'symbols' : 'digits';

  if (!studentId || newPin.length < 3 || newPin.length > 24) {
    return errorResponse('נא להזין מזהה תלמיד וקוד חדש תקין (לפחות 3 תווים).', 400, 'INVALID_INPUT');
  }

  const student = await env.DB.prepare(
    `SELECT id, classroom_id FROM students WHERE id = ?`
  )
    .bind(studentId)
    .first<{ id: string; classroom_id: string }>();

  if (!student) {
    return errorResponse('התלמיד לא נמצא.', 404, 'STUDENT_NOT_FOUND');
  }

  const teacherScope =
    user.role === 'teacher' ? await getTeacherScope(env.DB, user.subjectId) : undefined;
  if (!canAccessStudentRecord(user, student.id, student.classroom_id, teacherScope)) {
    return errorResponse('אין הרשאה לאפס קוד לתלמיד זה.', 403, 'FORBIDDEN');
  }

  const { hash, salt } = await hashSecret(newPin);
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `UPDATE students SET pin_hash = ?, pin_salt = ?, pin_type = ?, updated_at = ? WHERE id = ?`
  )
    .bind(hash, salt, pinType, nowIso, student.id)
    .run();

  await revokeAllSessionsForSubject(env.DB, 'student', student.id);

  return jsonResponse({ ok: true, studentId: student.id });
};
