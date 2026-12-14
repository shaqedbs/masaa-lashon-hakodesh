import { generateRandomToken, sha256Hex } from './crypto';
import { parseCookies, SESSION_COOKIE_NAME } from './http';
import type {
  AppRole,
  D1Database,
  SessionUser,
  StaffRole,
  StaffSpecialty,
  StudentGender,
} from './types';

export const STAFF_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const STUDENT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

interface SessionRow {
  token_hash: string;
  subject_type: 'staff' | 'student';
  subject_id: string;
  role: AppRole;
  expires_at: string;
}

interface StaffRow {
  id: string;
  school_id: string;
  email: string;
  display_name: string;
  role: StaffRole;
  staff_specialty: StaffSpecialty;
  is_active: number;
}

interface StudentRow {
  id: string;
  classroom_id: string;
  display_name: string;
  gender: StudentGender;
  school_id: string;
}

export async function createSession(
  db: D1Database,
  params: {
    subjectType: 'staff' | 'student';
    subjectId: string;
    role: AppRole;
    ttlSeconds?: number;
  }
): Promise<{ rawToken: string; maxAgeSeconds: number }> {
  const maxAgeSeconds =
    params.ttlSeconds ??
    (params.subjectType === 'staff' ? STAFF_SESSION_TTL_SECONDS : STUDENT_SESSION_TTL_SECONDS);
  const rawToken = generateRandomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO sessions (token_hash, subject_type, subject_id, role, expires_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(tokenHash, params.subjectType, params.subjectId, params.role, expiresAt)
    .run();

  return { rawToken, maxAgeSeconds };
}

export async function getAuthenticatedSession(
  db: D1Database,
  request: Request
): Promise<SessionUser | null> {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const session = await db
    .prepare(
      `SELECT token_hash, subject_type, subject_id, role, expires_at
       FROM sessions
       WHERE token_hash = ?`
    )
    .bind(tokenHash)
    .first<SessionRow>();

  if (!session) return null;

  if (Date.parse(session.expires_at) <= Date.now()) {
    await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }

  if (session.subject_type === 'staff') {
    const staff = await db
      .prepare(
        `SELECT id, school_id, email, display_name, role, staff_specialty, is_active
         FROM users
         WHERE id = ?`
      )
      .bind(session.subject_id)
      .first<StaffRow>();

    if (!staff || staff.is_active !== 1) return null;

    return {
      subjectType: 'staff',
      subjectId: staff.id,
      role: staff.role,
      displayName: staff.display_name,
      email: staff.email,
      schoolId: staff.school_id,
      staffSpecialty: staff.staff_specialty,
    };
  }

  const student = await db
    .prepare(
      `SELECT s.id, s.classroom_id, s.display_name, s.gender, c.school_id
       FROM students s
       INNER JOIN classrooms c ON c.id = s.classroom_id
       WHERE s.id = ?`
    )
    .bind(session.subject_id)
    .first<StudentRow>();

  if (!student) return null;

  return {
    subjectType: 'student',
    subjectId: student.id,
    role: 'student',
    displayName: student.display_name,
    schoolId: student.school_id,
    classroomId: student.classroom_id,
    gender: student.gender,
  };
}

export async function revokeSessionFromRequest(db: D1Database, request: Request): Promise<void> {
  const cookies = parseCookies(request);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return;
  const tokenHash = await sha256Hex(rawToken);
  await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export async function revokeAllSessionsForSubject(
  db: D1Database,
  subjectType: 'staff' | 'student',
  subjectId: string
): Promise<void> {
  await db
    .prepare(`DELETE FROM sessions WHERE subject_type = ? AND subject_id = ?`)
    .bind(subjectType, subjectId)
    .run();
}
