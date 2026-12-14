import { revokeSessionFromRequest } from '../_lib/auth';
import { buildClearSessionCookie, jsonResponse } from '../_lib/http';
import type { PagesFunctionHandler } from '../_lib/types';

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  await revokeSessionFromRequest(env.DB, request);
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildClearSessionCookie() }
  );
};
