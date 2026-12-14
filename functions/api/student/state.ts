import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import { canAccessStudentRecord, getTeacherScope, requireAuth } from '../_lib/rbac';
import type { PagesFunctionHandler, PinType, StudentGender } from '../_lib/types';

interface StudentStateRow {
  id: string;
  classroom_id: string;
  display_name: string;
  gender: StudentGender;
  pin_type: PinType;
  state_json: string;
  updated_at: string;
}

async function resolveTargetStudent(
  env: Parameters<PagesFunctionHandler>[0]['env'],
  request: Request
): Promise<
  | { row: StudentStateRow }
  | { response: Response }
> {
  const auth = await requireAuth(env, request);
  if ('response' in auth) return auth;
  const { user } = auth;

  const url = new URL(request.url);
  const requestedId = url.searchParams.get('studentId')?.trim();

  let targetId: string;
  if (user.role === 'student') {
    if (requestedId && requestedId !== user.subjectId) {
      return { response: errorResponse('אין הרשאה לגשת לנתוני תלמיד אחר.', 403, 'FORBIDDEN') };
    }
    targetId = user.subjectId;
  } else {
    if (!requestedId) {
      return { response: errorResponse('חסר מזהה תלמיד (studentId).', 400, 'MISSING_STUDENT_ID') };
    }
    targetId = requestedId;
  }

  const row = await env.DB.prepare(
    `SELECT id, classroom_id, display_name, gender, pin_type, state_json, updated_at
     FROM students
     WHERE id = ?`
  )
    .bind(targetId)
    .first<StudentStateRow>();

  if (!row) {
    return { response: errorResponse('התלמיד לא נמצא.', 404, 'STUDENT_NOT_FOUND') };
  }

  const teacherScope = user.role === 'teacher' ? await getTeacherScope(env.DB, user.subjectId) : undefined;
  if (!canAccessStudentRecord(user, row.id, row.classroom_id, teacherScope)) {
    return { response: errorResponse('אין הרשאה לגשת לתלמיד זה.', 403, 'FORBIDDEN') };
  }

  return { row };
}

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const resolved = await resolveTargetStudent(env, request);
  if ('response' in resolved) return resolved.response;

  const { row } = resolved;
  let state: Record<string, unknown> = {};
  try {
    state = JSON.parse(row.state_json || '{}') as Record<string, unknown>;
  } catch {
    state = {};
  }

  return jsonResponse({
    student: {
      id: row.id,
      classroomId: row.classroom_id,
      displayName: row.display_name,
      gender: row.gender,
      pinType: row.pin_type,
      state,
      updatedAt: row.updated_at,
    },
  });
};

export const onRequestPut: PagesFunctionHandler = async ({ request, env }) => {
  const resolved = await resolveTargetStudent(env, request);
  if ('response' in resolved) return resolved.response;

  const parsed = await readJsonBody<{ state?: Record<string, unknown> }>(request, 512 * 1024);
  if (!parsed.ok) return parsed.response;

  if (!parsed.data.state || typeof parsed.data.state !== 'object' || Array.isArray(parsed.data.state)) {
    return errorResponse('שדה state חייב להיות אובייקט תקין.', 400, 'INVALID_STATE');
  }

  // Strip any sensitive or immutable credential fields before persisting
  const sanitizedState = { ...parsed.data.state };
  delete sanitizedState.pinHash;
  delete sanitizedState.pinSalt;
  delete sanitizedState.pinPlain;

  const nowIso = new Date().toISOString();
  const stateJson = JSON.stringify(sanitizedState);

  await env.DB.prepare(
    `UPDATE students
     SET state_json = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(stateJson, nowIso, resolved.row.id)
    .run();

  return jsonResponse({
    ok: true,
    studentId: resolved.row.id,
    updatedAt: nowIso,
  });
};
