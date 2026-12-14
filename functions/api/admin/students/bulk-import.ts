import { generateId, hashSecret } from '../../_lib/crypto';
import { errorResponse, jsonResponse, readJsonBody } from '../../_lib/http';
import { ALL_STAFF_ROLES, canManageClassroom, getTeacherScope, requireAuth } from '../../_lib/rbac';
import type { PagesFunctionHandler, PinType, StudentGender } from '../../_lib/types';

export interface BulkStudentInputRow {
  displayName: string;
  gender: StudentGender;
  pin: string;
  pinType?: PinType;
}

interface BulkImportPayload {
  classroomId?: string;
  rows?: BulkStudentInputRow[];
  csvText?: string;
}

function normalizeGender(raw?: string): StudentGender | null {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'male' || v === 'm' || v === 'זכר' || v === 'בן' || v === 'בנים') return 'male';
  if (v === 'female' || v === 'f' || v === 'נקבה' || v === 'בת' || v === 'בנות') return 'female';
  return null;
}

export function parseBulkStudentLines(csvText: string): {
  rows: BulkStudentInputRow[];
  errors: string[];
} {
  const rows: BulkStudentInputRow[] = [];
  const errors: string[] = [];

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  lines.forEach((line, idx) => {
    const parts = line.split(/[,;\t]/).map((p) => p.trim());
    if (parts.length < 3) {
      errors.push(`שורה ${idx + 1}: נדרש פורמט "שם פרטי + אות, מגדר, קוד כניסה".`);
      return;
    }
    const [displayName, rawGender, pin, rawPinType] = parts;
    const gender = normalizeGender(rawGender);
    if (!displayName || displayName.length < 2 || displayName.length > 40) {
      errors.push(`שורה ${idx + 1}: שם לא תקין.`);
      return;
    }
    if (!gender) {
      errors.push(`שורה ${idx + 1}: מגדר לא מזוהה ("${rawGender}"). השתמשו ב-זכר/נקבה או male/female.`);
      return;
    }
    if (!pin || pin.length < 3 || pin.length > 24) {
      errors.push(`שורה ${idx + 1}: קוד כניסה חייב להכיל לפחות 3 תווים.`);
      return;
    }
    const pinType: PinType = rawPinType === 'symbols' ? 'symbols' : 'digits';
    rows.push({ displayName, gender, pin, pinType });
  });

  return { rows, errors };
}

export const onRequestPost: PagesFunctionHandler = async ({ request, env }) => {
  const auth = await requireAuth(env, request, ALL_STAFF_ROLES);
  if ('response' in auth) return auth.response;
  const { user } = auth;

  const parsed = await readJsonBody<BulkImportPayload>(request, 128 * 1024);
  if (!parsed.ok) return parsed.response;

  const classroomId = (parsed.data.classroomId || '').trim();
  if (!classroomId) {
    return errorResponse('נא לבחור כיתה לייבוא התלמידים.', 400, 'MISSING_CLASSROOM_ID');
  }

  const classroom = await env.DB.prepare(
    `SELECT id, school_id, grade_label FROM classrooms WHERE id = ? AND school_id = ?`
  )
    .bind(classroomId, user.schoolId)
    .first<{ id: string; school_id: string; grade_label: string }>();

  if (!classroom) {
    return errorResponse('הכיתה שנבחרה לא נמצאה.', 404, 'CLASSROOM_NOT_FOUND');
  }

  const teacherScope =
    user.role === 'teacher' ? await getTeacherScope(env.DB, user.subjectId) : undefined;
  if (!canManageClassroom(user, classroom.id, teacherScope)) {
    return errorResponse('אין הרשאה לייבא תלמידים לכיתה שאינה משויכת אליך.', 403, 'FORBIDDEN');
  }

  let rows: BulkStudentInputRow[] = [];
  if (Array.isArray(parsed.data.rows) && parsed.data.rows.length > 0) {
    for (let i = 0; i < parsed.data.rows.length; i++) {
      const r = parsed.data.rows[i];
      const gender = normalizeGender(r.gender);
      if (!r.displayName?.trim() || !gender || !r.pin?.trim() || r.pin.trim().length < 3) {
        return errorResponse(`שורה ${i + 1} מכילה נתונים חסרים או לא תקינים.`, 400, 'INVALID_ROW');
      }
      rows.push({
        displayName: r.displayName.trim(),
        gender,
        pin: r.pin.trim(),
        pinType: r.pinType === 'symbols' ? 'symbols' : 'digits',
      });
    }
  } else if (typeof parsed.data.csvText === 'string' && parsed.data.csvText.trim()) {
    const res = parseBulkStudentLines(parsed.data.csvText);
    if (res.errors.length > 0) {
      return errorResponse(res.errors.slice(0, 5).join(' '), 400, 'INVALID_CSV');
    }
    rows = res.rows;
  }

  if (rows.length === 0) {
    return errorResponse('לא הוזנו שורות תלמידים לייבוא.', 400, 'EMPTY_IMPORT');
  }
  if (rows.length > 60) {
    return errorResponse('ניתן לייבא עד 60 תלמידים בפעולה אחת.', 400, 'TOO_MANY_ROWS');
  }

  const nowIso = new Date().toISOString();
  const created: Array<{
    id: string;
    classroomId: string;
    displayName: string;
    gender: StudentGender;
    pinType: PinType;
  }> = [];

  for (const row of rows) {
    const id = generateId('stu');
    const { hash, salt } = await hashSecret(row.pin);
    const initialState = {
      gender: row.gender,
      placementCompleted: false,
    };

    await env.DB.prepare(
      `INSERT INTO students (id, classroom_id, display_name, gender, pin_type, pin_hash, pin_salt, state_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        classroom.id,
        row.displayName,
        row.gender,
        row.pinType || 'digits',
        hash,
        salt,
        JSON.stringify(initialState),
        nowIso
      )
      .run();

    created.push({
      id,
      classroomId: classroom.id,
      displayName: row.displayName,
      gender: row.gender,
      pinType: row.pinType || 'digits',
    });
  }

  return jsonResponse({ ok: true, count: created.length, students: created }, 201);
};
