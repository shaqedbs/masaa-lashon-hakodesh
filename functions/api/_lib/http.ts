export const SESSION_COOKIE_NAME = 'mlh_session';

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(extraHeaders || {}),
  });
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorResponse(
  message: string,
  status = 400,
  code?: string,
  extraHeaders?: Record<string, string>
): Response {
  return jsonResponse({ error: message, ...(code ? { code } : {}) }, status, extraHeaders);
}

export function parseCookies(request: Request): Record<string, string> {
  const raw = request.headers.get('Cookie');
  if (!raw) return {};
  const cookies: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function buildSessionCookie(rawToken: string, maxAgeSeconds = 60 * 60 * 24 * 7): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function readJsonBody<T>(
  request: Request,
  maxBytes = 256 * 1024
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return { ok: false, response: errorResponse('גודל הבקשה חורג מהמותר.', 413, 'PAYLOAD_TOO_LARGE') };
    }
  }
  try {
    const text = await request.text();
    if (text.length > maxBytes) {
      return { ok: false, response: errorResponse('גודל הבקשה חורג מהמותר.', 413, 'PAYLOAD_TOO_LARGE') };
    }
    if (!text.trim()) {
      return { ok: true, data: {} as T };
    }
    const parsed = JSON.parse(text) as T;
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, response: errorResponse('גוף הבקשה אינו JSON תקין.', 400, 'INVALID_JSON') };
  }
}
