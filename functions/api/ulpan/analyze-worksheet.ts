import { errorResponse, jsonResponse } from '../_lib/http';
import { ALL_STAFF_ROLES, requireAuth } from '../_lib/rbac';
import type { PagesFunctionHandler } from '../_lib/types';

export const MAX_WORKSHEET_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 12;
const rateLimitBuckets = new Map<string, number[]>();

export function checkWorksheetRateLimit(
  userId: string,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitBuckets.get(userId) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000));
    rateLimitBuckets.set(userId, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(nowMs);
  rateLimitBuckets.set(userId, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function stripHebrewNikud(text: string): string {
  return text.replace(/[\u0591-\u05C7]/g, '');
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ALL_STAFF_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const rate = checkWorksheetRateLimit(user.subjectId);
  if (!rate.allowed) {
    return errorResponse(
      'בוצעו יותר מדי בקשות ניתוח בדקות האחרונות. נסו שוב בעוד מספר דקות.',
      429,
      'RATE_LIMITED',
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  const geminiKey = env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    return errorResponse(
      'שירות ניתוח דפי העבודה (GEMINI_API_KEY) אינו מוגדר כרגע בשרת.',
      503,
      'GEMINI_NOT_CONFIGURED'
    );
  }

  const contentType = request.headers.get('Content-Type') || '';
  let mimeType = '';
  let base64Data = '';
  let byteLength = 0;

  if (contentType.includes('multipart/form-data')) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return errorResponse('לא ניתן לקרוא את הקובץ שהועלה.', 400, 'INVALID_MULTIPART');
    }

    const fileEntry = formData.get('file');
    if (!fileEntry || typeof fileEntry === 'string') {
      return errorResponse('נא לצרף קובץ תמונה או PDF לניתוח.', 400, 'MISSING_FILE');
    }

    mimeType = (fileEntry.type || '').toLowerCase();
    byteLength = fileEntry.size;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return errorResponse(
        'סוג הקובץ אינו נתמך. מותר להעלות JPG, PNG, WebP או PDF בלבד.',
        415,
        'UNSUPPORTED_MEDIA_TYPE'
      );
    }
    if (byteLength === 0 || byteLength > MAX_WORKSHEET_BYTES) {
      return errorResponse('גודל הקובץ חורג מהמותר (מקסימום 5MB).', 413, 'FILE_TOO_LARGE');
    }

    base64Data = arrayBufferToBase64(await fileEntry.arrayBuffer());
  } else if (contentType.includes('application/json')) {
    let body: { imageBase64?: string; mimeType?: string };
    try {
      body = (await request.json()) as { imageBase64?: string; mimeType?: string };
    } catch {
      return errorResponse('גוף הבקשה אינו תקין.', 400, 'INVALID_JSON');
    }

    mimeType = (body.mimeType || '').toLowerCase();
    base64Data = (body.imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return errorResponse(
        'סוג הקובץ אינו נתמך. מותר להעלות JPG, PNG, WebP או PDF בלבד.',
        415,
        'UNSUPPORTED_MEDIA_TYPE'
      );
    }
    byteLength = Math.floor((base64Data.length * 3) / 4);
    if (!base64Data || byteLength > MAX_WORKSHEET_BYTES) {
      return errorResponse('גודל הקובץ חורג מהמותר (מקסימום 5MB).', 413, 'FILE_TOO_LARGE');
    }
  } else {
    return errorResponse('נא לשלוח את הקובץ כ-multipart/form-data או JSON.', 415, 'UNSUPPORTED_CONTENT_TYPE');
  }

  const prompt =
    'את מורה מומחית לאולפן עברית לילדים דוברי צרפתית. חלצי מתוך דף העבודה את הטקסט העברי ואת 6-10 מילות המפתח המנוקדות. החזירי JSON בלבד בפורמט:\n' +
    '{"title":"כותרת קצרה","rawText":"הטקסט המלא מהדף","words":[{"wordNikud":"מילה מנוקדת","meaningHe":"הסבר קצר לילד בעברית","meaningFr":"traduction courte","emoji":"📘","similarWords":["מילה דומה 1","מילה דומה 2"],"sampleSentenceHe":"משפט תרגול עם ___"}]}';

  const geminiRes = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: { response_mime_type: 'application/json' },
      }),
    }
  );

  if (!geminiRes.ok) {
    return errorResponse(
      `שגיאה בשירות ניתוח הדפים (${geminiRes.status}). נסו שוב מאוחר יותר.`,
      502,
      'UPSTREAM_GEMINI_ERROR'
    );
  }

  const json = (await geminiRes.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

  let parsed: {
    title?: string;
    rawText?: string;
    words?: Array<{
      wordNikud?: string;
      meaningHe?: string;
      meaningFr?: string;
      emoji?: string;
      similarWords?: string[];
      sampleSentenceHe?: string;
    }>;
  };
  try {
    parsed = JSON.parse(text);
  } catch {
    return errorResponse('תשובת הניתוח לא הייתה במבנה צפוי. נסו להעלות תמונה ברורה יותר.', 502, 'INVALID_AI_JSON');
  }

  const nowTs = Date.now();
  const words = (parsed.words || [])
    .filter((w) => typeof w.wordNikud === 'string' && w.wordNikud.trim().length > 0)
    .slice(0, 14)
    .map((w, idx) => {
      const wordNikud = w.wordNikud!.trim();
      return {
        id: `ws-gem-${nowTs}-${idx}`,
        wordNikud,
        wordPlain: stripHebrewNikud(wordNikud),
        meaningHe: (w.meaningHe || '').trim() || `מילה מדף העבודה`,
        meaningFr: w.meaningFr?.trim() || undefined,
        emoji: w.emoji?.trim() || '🌟',
        similarWords:
          Array.isArray(w.similarWords) && w.similarWords.length > 0
            ? w.similarWords.slice(0, 3)
            : ['שָׁלוֹם', 'סֵפֶר'],
        sampleSentenceHe:
          (w.sampleSentenceHe || '').trim() || `הַתַּלְמִיד לוֹמֵד אֶת הַמִּלָּה "___".`,
      };
    });

  return jsonResponse({
    title: parsed.title?.trim() || undefined,
    rawText: (parsed.rawText || '').trim() || words.map((w) => w.wordNikud).join(' '),
    words,
  });
};
