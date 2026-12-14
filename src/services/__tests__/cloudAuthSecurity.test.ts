import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  hashSecret,
  PBKDF2_ITERATIONS,
  sha256Hex,
  timingSafeEqualString,
  verifySecret,
} from '../../../functions/api/_lib/crypto';
import {
  canAccessAdminEndpoint,
  canAccessStudentRecord,
  canCreateStaffWithRole,
  canManageClassroom,
  canUseWorksheetAnalyzer,
} from '../../../functions/api/_lib/rbac';
import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
  Env,
  PagesContext,
  SessionUser,
  TeacherScope,
} from '../../../functions/api/_lib/types';
import { onRequestPost as bootstrapPost } from '../../../functions/api/auth/bootstrap';
import { onRequestGet as studentStateGet } from '../../../functions/api/student/state';
import { onRequestGet as adminClassroomsGet, onRequestPost as adminClassroomsPost } from '../../../functions/api/admin/classrooms';
import { onRequestGet as adminStaffGet, onRequestPost as adminStaffPost } from '../../../functions/api/admin/staff';
import { onRequestPost as bulkImportPost, parseBulkStudentLines } from '../../../functions/api/admin/students/bulk-import';
import { onRequestPost as analyzeWorksheetPost } from '../../../functions/api/ulpan/analyze-worksheet';
import { buildEmptyDatabase, loadDatabase } from '../dataStore';

interface MockDbTables {
  schools: Array<{ id: string; name: string; stream: string }>;
  users: Array<{
    id: string;
    school_id: string;
    email: string;
    display_name: string;
    role: 'super_admin' | 'school_admin' | 'teacher';
    staff_specialty: 'homeroom' | 'ulpan' | 'admin';
    password_hash: string;
    password_salt: string;
    is_active: number;
    created_at: string;
  }>;
  classrooms: Array<{
    id: string;
    school_id: string;
    name: string;
    grade_label: string;
    gender_track: 'boys' | 'girls' | 'mixed';
    join_code: string;
    chumash: string;
    teacher_id: string | null;
    created_at: string;
  }>;
  students: Array<{
    id: string;
    classroom_id: string;
    display_name: string;
    gender: 'male' | 'female';
    pin_type: 'digits' | 'symbols';
    pin_hash: string;
    pin_salt: string;
    state_json: string;
    updated_at: string;
  }>;
  sessions: Array<{
    token_hash: string;
    subject_type: 'staff' | 'student';
    subject_id: string;
    role: 'super_admin' | 'school_admin' | 'teacher' | 'student';
    expires_at: string;
  }>;
  teacher_classroom_access: Array<{
    user_id: string;
    classroom_id: string;
    student_ids_json: string | null;
  }>;
}

function createMockD1(initial?: Partial<MockDbTables>): { db: D1Database; tables: MockDbTables } {
  const tables: MockDbTables = {
    schools: [{ id: 'school-default', name: 'מסע בארץ לשון הקודש', stream: 'תתמ"ד' }],
    users: [],
    classrooms: [],
    students: [],
    sessions: [],
    teacher_classroom_access: [],
    ...initial,
  };

  const makeStmt = (sql: string, bindings: unknown[] = []): D1PreparedStatement => {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    const execute = async <T>(): Promise<D1Result<T>> => {
      if (normalized.startsWith('SELECT COUNT(*) AS cnt FROM users')) {
        return { results: [{ cnt: tables.users.length } as T], success: true, meta: {} };
      }
      if (normalized.startsWith('INSERT INTO schools') || normalized.startsWith('INSERT OR IGNORE INTO schools')) {
        return { results: [], success: true, meta: {} };
      }
      if (normalized.startsWith('INSERT INTO users')) {
        const [id, school_id, email, display_name, hash, salt] = bindings as string[];
        // Handle bootstrap (role literal 'super_admin') vs admin/staff (role bound)
        if (normalized.includes("'super_admin'")) {
          tables.users.push({
            id,
            school_id,
            email,
            display_name,
            role: 'super_admin',
            staff_specialty: 'admin',
            password_hash: hash,
            password_salt: salt,
            is_active: 1,
            created_at: new Date().toISOString(),
          });
        } else {
          const [uId, uSchool, uEmail, uName, uRole, uSpec, uHash, uSalt] = bindings as string[];
          tables.users.push({
            id: uId,
            school_id: uSchool,
            email: uEmail,
            display_name: uName,
            role: uRole as 'super_admin' | 'school_admin' | 'teacher',
            staff_specialty: uSpec as 'homeroom' | 'ulpan' | 'admin',
            password_hash: uHash,
            password_salt: uSalt,
            is_active: 1,
            created_at: new Date().toISOString(),
          });
        }
        return { results: [], success: true, meta: {} };
      }
      if (normalized.startsWith('INSERT INTO sessions')) {
        const [token_hash, subject_type, subject_id, role, expires_at] = bindings as string[];
        tables.sessions.push({
          token_hash,
          subject_type: subject_type as 'staff' | 'student',
          subject_id,
          role: role as 'super_admin' | 'school_admin' | 'teacher' | 'student',
          expires_at,
        });
        return { results: [], success: true, meta: {} };
      }
      if (normalized.startsWith('SELECT token_hash, subject_type, subject_id, role, expires_at FROM sessions')) {
        const [tokenHash] = bindings as string[];
        const found = tables.sessions.filter((s) => s.token_hash === tokenHash);
        return { results: found as T[], success: true, meta: {} };
      }
      if (normalized.startsWith('SELECT id, school_id, email, display_name, role, staff_specialty, is_active FROM users WHERE id = ?')) {
        const [uid] = bindings as string[];
        return { results: tables.users.filter((u) => u.id === uid) as T[], success: true, meta: {} };
      }
      if (normalized.startsWith('SELECT s.id, s.classroom_id, s.display_name, s.gender, c.school_id FROM students s')) {
        const [sid] = bindings as string[];
        const rows = tables.students
          .filter((s) => s.id === sid)
          .map((s) => {
            const cls = tables.classrooms.find((c) => c.id === s.classroom_id);
            return { ...s, school_id: cls?.school_id || 'school-default' };
          });
        return { results: rows as T[], success: true, meta: {} };
      }
      if (normalized.startsWith('SELECT id, classroom_id, display_name, gender, pin_type, state_json, updated_at FROM students WHERE id = ?')) {
        const [sid] = bindings as string[];
        return { results: tables.students.filter((s) => s.id === sid) as T[], success: true, meta: {} };
      }
      if (normalized.startsWith('SELECT id FROM classrooms WHERE teacher_id = ?')) {
        const [uid] = bindings as string[];
        return {
          results: tables.classrooms.filter((c) => c.teacher_id === uid).map((c) => ({ id: c.id })) as T[],
          success: true,
          meta: {},
        };
      }
      if (normalized.startsWith('SELECT classroom_id, student_ids_json FROM teacher_classroom_access WHERE user_id = ?')) {
        const [uid] = bindings as string[];
        return {
          results: tables.teacher_classroom_access.filter((a) => a.user_id === uid) as T[],
          success: true,
          meta: {},
        };
      }
      if (normalized.startsWith('SELECT id, school_id, name, grade_label, gender_track, join_code, chumash, teacher_id, created_at FROM classrooms')) {
        const [schoolId] = bindings as string[];
        return {
          results: tables.classrooms.filter((c) => c.school_id === schoolId) as T[],
          success: true,
          meta: {},
        };
      }
      if (normalized.startsWith('SELECT s.id, s.classroom_id, s.display_name, s.gender, s.pin_type, s.state_json, s.updated_at FROM students s INNER JOIN classrooms c')) {
        const [schoolId] = bindings as string[];
        const clsIds = new Set(tables.classrooms.filter((c) => c.school_id === schoolId).map((c) => c.id));
        return {
          results: tables.students.filter((s) => clsIds.has(s.classroom_id)) as T[],
          success: true,
          meta: {},
        };
      }
      if (normalized.startsWith('SELECT id, school_id, grade_label FROM classrooms WHERE id = ?')) {
        const [cid, schoolId] = bindings as string[];
        return {
          results: tables.classrooms.filter((c) => c.id === cid && c.school_id === schoolId) as T[],
          success: true,
          meta: {},
        };
      }
      if (normalized.startsWith('SELECT id FROM users WHERE email = ?')) {
        const [email] = bindings as string[];
        return { results: tables.users.filter((u) => u.email === email) as T[], success: true, meta: {} };
      }
      if (normalized.startsWith('INSERT INTO students')) {
        const [id, classroom_id, display_name, gender, pin_type, pin_hash, pin_salt, state_json, updated_at] =
          bindings as string[];
        tables.students.push({
          id,
          classroom_id,
          display_name,
          gender: gender as 'male' | 'female',
          pin_type: pin_type as 'digits' | 'symbols',
          pin_hash,
          pin_salt,
          state_json,
          updated_at,
        });
        return { results: [], success: true, meta: {} };
      }
      return { results: [], success: true, meta: {} };
    };

    return {
      bind(...values: unknown[]) {
        return makeStmt(sql, values);
      },
      async first<T>() {
        const res = await execute<T>();
        return res.results[0] ?? null;
      },
      async run<T>() {
        return execute<T>();
      },
      async all<T>() {
        return execute<T>();
      },
    };
  };

  return {
    tables,
    db: {
      prepare(query: string) {
        return makeStmt(query);
      },
      async batch<T>(statements: D1PreparedStatement[]) {
        const out: D1Result<T>[] = [];
        for (const st of statements) {
          out.push(await st.run<T>());
        }
        return out;
      },
    },
  };
}

function makeContext(request: Request, env: Env): PagesContext {
  return {
    request,
    env,
    params: {},
    waitUntil: () => {},
    next: async () => new Response('Not found', { status: 404 }),
  };
}

describe('PBKDF2 Web Crypto Authentication Primitives', () => {
  it('uses 100,000 PBKDF2-SHA256 iterations with unique random salts and rejects wrong secrets', async () => {
    expect(PBKDF2_ITERATIONS).toBe(100_000);

    const h1 = await hashSecret('StrongPass#2026');
    const h2 = await hashSecret('StrongPass#2026');

    expect(h1.salt).toMatch(/^[0-9a-f]{32}$/);
    expect(h1.hash).toMatch(/^[0-9a-f]{64}$/);
    // Per-user random salt ensures identical secrets never produce identical hashes
    expect(h1.salt).not.toBe(h2.salt);
    expect(h1.hash).not.toBe(h2.hash);

    expect(await verifySecret('StrongPass#2026', h1.hash, h1.salt)).toBe(true);
    expect(await verifySecret('WrongPass#2026', h1.hash, h1.salt)).toBe(false);
    expect(await verifySecret('', h1.hash, h1.salt)).toBe(false);
    expect(await verifySecret('StrongPass#2026', h1.hash, h2.salt)).toBe(false);

    // Student PIN verification
    const pinHash = await hashSecret('4829');
    expect(await verifySecret('4829', pinHash.hash, pinHash.salt)).toBe(true);
    expect(await verifySecret('4828', pinHash.hash, pinHash.salt)).toBe(false);

    // Constant-time string comparison
    expect(timingSafeEqualString('secret-abc', 'secret-abc')).toBe(true);
    expect(timingSafeEqualString('secret-abc', 'secret-abd')).toBe(false);
    expect(timingSafeEqualString('secret-abc', 'short')).toBe(false);
  });
});

describe('4-Level RBAC Enforcement (super_admin, school_admin, teacher, student)', () => {
  const superAdmin: SessionUser = {
    subjectType: 'staff',
    subjectId: 'usr-super',
    role: 'super_admin',
    displayName: 'Admin',
    schoolId: 'school-default',
  };
  const schoolAdmin: SessionUser = {
    subjectType: 'staff',
    subjectId: 'usr-school',
    role: 'school_admin',
    displayName: 'Principal',
    schoolId: 'school-default',
  };
  const teacher: SessionUser = {
    subjectType: 'staff',
    subjectId: 'usr-teacher',
    role: 'teacher',
    displayName: 'Teacher',
    schoolId: 'school-default',
  };
  const studentA: SessionUser = {
    subjectType: 'student',
    subjectId: 'stu-a',
    role: 'student',
    displayName: 'Student A.',
    schoolId: 'school-default',
    classroomId: 'cls-1',
    gender: 'male',
  };

  it('enforces pure permission matrix across all 4 roles', () => {
    const teacherScope: TeacherScope = {
      classroomIds: new Set(['cls-1', 'cls-2']),
      studentRestrictions: new Map<string, Set<string> | null>([
        ['cls-1', null], // full access to cls-1
        ['cls-2', new Set(['stu-ulpan-1'])], // specialist access only to 1 student in cls-2
      ]),
    };

    // Student isolation
    expect(canAccessStudentRecord(studentA, 'stu-a', 'cls-1')).toBe(true);
    expect(canAccessStudentRecord(studentA, 'stu-b', 'cls-1')).toBe(false);
    expect(canAccessAdminEndpoint('student', 'classrooms', 'GET')).toBe(false);
    expect(canAccessAdminEndpoint('student', 'staff', 'GET')).toBe(false);
    expect(canAccessAdminEndpoint('student', 'students_bulk_import', 'POST')).toBe(false);
    expect(canUseWorksheetAnalyzer('student')).toBe(false);

    // Teacher classroom & subset scope
    expect(canAccessStudentRecord(teacher, 'stu-a', 'cls-1', teacherScope)).toBe(true);
    expect(canAccessStudentRecord(teacher, 'stu-ulpan-1', 'cls-2', teacherScope)).toBe(true);
    expect(canAccessStudentRecord(teacher, 'stu-other-in-cls2', 'cls-2', teacherScope)).toBe(false);
    expect(canAccessStudentRecord(teacher, 'stu-in-cls3', 'cls-3', teacherScope)).toBe(false);
    expect(canManageClassroom(teacher, 'cls-1', teacherScope)).toBe(true);
    expect(canManageClassroom(teacher, 'cls-3', teacherScope)).toBe(false);
    expect(canAccessAdminEndpoint('teacher', 'staff', 'GET')).toBe(false);
    expect(canAccessAdminEndpoint('teacher', 'classrooms', 'POST')).toBe(false);
    expect(canUseWorksheetAnalyzer('teacher')).toBe(true);

    // school_admin vs super_admin staff creation bounds
    expect(canCreateStaffWithRole('school_admin', 'teacher')).toBe(true);
    expect(canCreateStaffWithRole('school_admin', 'super_admin')).toBe(false);
    expect(canCreateStaffWithRole('school_admin', 'school_admin')).toBe(false);
    expect(canCreateStaffWithRole('super_admin', 'super_admin')).toBe(true);
    expect(canCreateStaffWithRole('super_admin', 'school_admin')).toBe(true);
    expect(canAccessStudentRecord(schoolAdmin, 'stu-in-cls3', 'cls-3')).toBe(true);
    expect(canAccessStudentRecord(superAdmin, 'stu-in-cls3', 'cls-3')).toBe(true);
  });

  it('enforces RBAC at HTTP endpoint level for student, teacher, school_admin, and bootstrap', async () => {
    const { db, tables } = createMockD1({
      users: [
        {
          id: 'usr-teacher-1',
          school_id: 'school-default',
          email: 't1@school.example',
          display_name: 'Homeroom T1',
          role: 'teacher',
          staff_specialty: 'homeroom',
          password_hash: 'aa',
          password_salt: 'bb',
          is_active: 1,
          created_at: new Date().toISOString(),
        },
        {
          id: 'usr-school-admin',
          school_id: 'school-default',
          email: 'principal@school.example',
          display_name: 'School Admin',
          role: 'school_admin',
          staff_specialty: 'admin',
          password_hash: 'aa',
          password_salt: 'bb',
          is_active: 1,
          created_at: new Date().toISOString(),
        },
      ],
      classrooms: [
        {
          id: 'cls-1',
          school_id: 'school-default',
          name: 'כיתה ב׳1',
          grade_label: 'ב׳',
          gender_track: 'boys',
          join_code: 'B1CODE',
          chumash: 'שמות',
          teacher_id: 'usr-teacher-1',
          created_at: new Date().toISOString(),
        },
        {
          id: 'cls-2',
          school_id: 'school-default',
          name: 'כיתה ד׳2',
          grade_label: 'ד׳',
          gender_track: 'girls',
          join_code: 'D2CODE',
          chumash: 'דברים',
          teacher_id: 'usr-other-teacher',
          created_at: new Date().toISOString(),
        },
      ],
      students: [
        {
          id: 'stu-1',
          classroom_id: 'cls-1',
          display_name: 'אורי מ.',
          gender: 'male',
          pin_type: 'digits',
          pin_hash: 'cc',
          pin_salt: 'dd',
          state_json: '{"effortCoins":50}',
          updated_at: new Date().toISOString(),
        },
        {
          id: 'stu-2',
          classroom_id: 'cls-2',
          display_name: 'נועה ש.',
          gender: 'female',
          pin_type: 'digits',
          pin_hash: 'ee',
          pin_salt: 'ff',
          state_json: '{"effortCoins":90}',
          updated_at: new Date().toISOString(),
        },
      ],
    });

    const future = new Date(Date.now() + 3600_000).toISOString();
    const stuToken = 'student-session-token';
    const teacherToken = 'teacher-session-token';
    const schoolAdminToken = 'school-admin-session-token';
    tables.sessions.push(
      { token_hash: await sha256Hex(stuToken), subject_type: 'student', subject_id: 'stu-1', role: 'student', expires_at: future },
      { token_hash: await sha256Hex(teacherToken), subject_type: 'staff', subject_id: 'usr-teacher-1', role: 'teacher', expires_at: future },
      { token_hash: await sha256Hex(schoolAdminToken), subject_type: 'staff', subject_id: 'usr-school-admin', role: 'school_admin', expires_at: future }
    );

    const env: Env = { DB: db, BOOTSTRAP_SECRET: 'test-bootstrap-secret-xyz' };

    // 1. Student can read own state, CANNOT read another student, CANNOT hit /api/admin/* or /api/ulpan/analyze-worksheet
    const stuOwnRes = await studentStateGet(
      makeContext(new Request('https://app.example/api/student/state', { headers: { Cookie: `mlh_session=${stuToken}` } }), env)
    );
    expect(stuOwnRes.status).toBe(200);

    const stuOtherRes = await studentStateGet(
      makeContext(new Request('https://app.example/api/student/state?studentId=stu-2', { headers: { Cookie: `mlh_session=${stuToken}` } }), env)
    );
    expect(stuOtherRes.status).toBe(403);

    const stuAdminClsRes = await adminClassroomsGet(
      makeContext(new Request('https://app.example/api/admin/classrooms', { headers: { Cookie: `mlh_session=${stuToken}` } }), env)
    );
    expect(stuAdminClsRes.status).toBe(403);

    const stuWorksheetRes = await analyzeWorksheetPost(
      makeContext(new Request('https://app.example/api/ulpan/analyze-worksheet', { method: 'POST', headers: { Cookie: `mlh_session=${stuToken}` } }), env)
    );
    expect(stuWorksheetRes.status).toBe(403);

    // 2. Teacher sees ONLY cls-1 & stu-1, gets 403 on stu-2, 403 on creating classrooms, 403 on bulk import into cls-2, 403 on /api/admin/staff
    const teacherClsRes = await adminClassroomsGet(
      makeContext(new Request('https://app.example/api/admin/classrooms', { headers: { Cookie: `mlh_session=${teacherToken}` } }), env)
    );
    expect(teacherClsRes.status).toBe(200);
    const teacherClsBody = (await teacherClsRes.json()) as { classrooms: Array<{ id: string }>; students: Array<{ id: string }> };
    expect(teacherClsBody.classrooms.map((c) => c.id)).toEqual(['cls-1']);
    expect(teacherClsBody.students.map((s) => s.id)).toEqual(['stu-1']);

    const teacherOtherStuRes = await studentStateGet(
      makeContext(new Request('https://app.example/api/student/state?studentId=stu-2', { headers: { Cookie: `mlh_session=${teacherToken}` } }), env)
    );
    expect(teacherOtherStuRes.status).toBe(403);

    const teacherCreateClsRes = await adminClassroomsPost(
      makeContext(
        new Request('https://app.example/api/admin/classrooms', {
          method: 'POST',
          headers: { Cookie: `mlh_session=${teacherToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'כיתה ג׳1', gradeLabel: 'ג׳', joinCode: 'G1TEST' }),
        }),
        env
      )
    );
    expect(teacherCreateClsRes.status).toBe(403);

    const teacherBulkWrongClsRes = await bulkImportPost(
      makeContext(
        new Request('https://app.example/api/admin/students/bulk-import', {
          method: 'POST',
          headers: { Cookie: `mlh_session=${teacherToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ classroomId: 'cls-2', csvText: 'תלמיד ג., זכר, 9912' }),
        }),
        env
      )
    );
    expect(teacherBulkWrongClsRes.status).toBe(403);

    const teacherStaffRes = await adminStaffGet(
      makeContext(new Request('https://app.example/api/admin/staff', { headers: { Cookie: `mlh_session=${teacherToken}` } }), env)
    );
    expect(teacherStaffRes.status).toBe(403);

    // 3. school_admin cannot escalate privileges to create a super_admin
    const escalateRes = await adminStaffPost(
      makeContext(
        new Request('https://app.example/api/admin/staff', {
          method: 'POST',
          headers: { Cookie: `mlh_session=${schoolAdminToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'newsuper@school.example',
            displayName: 'Rogue',
            password: 'StrongPassword123',
            role: 'super_admin',
          }),
        }),
        env
      )
    );
    expect(escalateRes.status).toBe(403);

    // 4. Bootstrap is rejected when users already exist (409)
    const repeatBootstrapRes = await bootstrapPost(
      makeContext(
        new Request('https://app.example/api/auth/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'admin@school.example',
            displayName: 'Admin',
            password: 'StrongPassword123',
            bootstrapSecret: 'test-bootstrap-secret-xyz',
          }),
        }),
        env
      )
    );
    expect(repeatBootstrapRes.status).toBe(409);
  });

  it('allows bootstrap ONLY when users table is empty and BOOTSTRAP_SECRET matches, and parses bulk CSV cleanly', async () => {
    const { db } = createMockD1();
    const env: Env = { DB: db, BOOTSTRAP_SECRET: 'init-secret-98765' };

    const badSecretRes = await bootstrapPost(
      makeContext(
        new Request('https://app.example/api/auth/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'admin@school.example',
            displayName: 'Admin',
            password: 'StrongPassword123',
            bootstrapSecret: 'wrong-secret',
          }),
        }),
        env
      )
    );
    expect(badSecretRes.status).toBe(403);

    const okRes = await bootstrapPost(
      makeContext(
        new Request('https://app.example/api/auth/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'admin@school.example',
            displayName: 'Main Admin',
            password: 'StrongPassword123',
            bootstrapSecret: 'init-secret-98765',
          }),
        }),
        env
      )
    );
    expect(okRes.status).toBe(201);
    const cookie = okRes.headers.get('Set-Cookie') || '';
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');

    const parsedBulk = parseBulkStudentLines('תלמיד א., זכר, 4821\nתלמידה ב., נקבה, 7392');
    expect(parsedBulk.errors).toEqual([]);
    expect(parsedBulk.rows).toHaveLength(2);
    expect(parsedBulk.rows[0].gender).toBe('male');
    expect(parsedBulk.rows[1].gender).toBe('female');
  });
});

describe('Security Hygiene: Zero Client API Keys, Zero 1234 Passwords, Zero Demo Data in src/', () => {
  function collectSrcFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir)) {
      if (entry === '__tests__') continue;
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        out.push(...collectSrcFiles(full));
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
        out.push(full);
      }
    }
    return out;
  }

  it('confirms zero API keys, zero 1234 credentials, and zero demo students remain in src/', () => {
    const srcRoot = resolve(process.cwd(), 'src');
    const files = collectSrcFiles(srcRoot);
    expect(files.length).toBeGreaterThan(10);

    const forbiddenPatterns = [
      /VITE_GEMINI_API_KEY/,
      /generativelanguage\.googleapis\.com/,
      /['"`]1234['"`]/,
      /resetDemoDatabase/,
      /clearDemoStudentsForLaunch/,
      /stu-refael/,
      /stu-noam/,
      /stu-daniel/,
      /teacher@tatmad\.school/,
      /ulpan@tatmad\.school/,
    ];

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(content, `Forbidden pattern ${pattern} found in ${file}`).not.toMatch(pattern);
      }
    }

    // Also verify default DB starts completely empty (no demo students/teachers/classrooms)
    const empty = buildEmptyDatabase();
    expect(empty.students).toHaveLength(0);
    expect(empty.teachers).toHaveLength(0);
    expect(empty.classrooms).toHaveLength(0);
    expect(loadDatabase().students).toHaveLength(0);
  });
});
