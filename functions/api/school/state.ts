import { errorResponse, jsonResponse, readJsonBody } from '../_lib/http';
import { ALL_STAFF_ROLES, requireAuth } from '../_lib/rbac';
import type { PagesFunctionHandler } from '../_lib/types';

export const onRequestGet: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const row = await env.DB.prepare(
    `SELECT state_json, updated_at FROM school_state WHERE school_id = ?`
  )
    .bind(user.schoolId)
    .first<{ state_json: string; updated_at: string }>();

  let state: Record<string, unknown> = {};
  try {
    state = JSON.parse(row?.state_json || '{}') as Record<string, unknown>;
  } catch {
    state = {};
  }

  return jsonResponse({
    schoolId: user.schoolId,
    state,
    updatedAt: row?.updated_at || null,
  });
};

export const onRequestPut: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ALL_STAFF_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const parsed = await readJsonBody<{ state?: Record<string, unknown> }>(request, 1024 * 1024);
  if (!parsed.ok) return parsed.response;

  if (!parsed.data.state || typeof parsed.data.state !== 'object' || Array.isArray(parsed.data.state)) {
    return errorResponse('שדה state אינו תקין.', 400, 'INVALID_STATE');
  }

  const nowIso = new Date().toISOString();
  const stateJson = JSON.stringify(parsed.data.state);

  await env.DB.prepare(
    `INSERT INTO school_state (school_id, state_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(school_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
  )
    .bind(user.schoolId, stateJson, nowIso)
    .run();

  return jsonResponse({ ok: true, updatedAt: nowIso });
};
