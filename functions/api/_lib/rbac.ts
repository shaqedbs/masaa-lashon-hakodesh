import { getAuthenticatedSession } from './auth';
import { errorResponse } from './http';
import type { AppRole, D1Database, Env, SessionUser, StaffRole, TeacherScope } from './types';

export const ALL_STAFF_ROLES: readonly StaffRole[] = ['super_admin', 'school_admin', 'teacher'];
export const ADMIN_ROLES: readonly StaffRole[] = ['super_admin', 'school_admin'];

export function isStaffRole(role: AppRole): role is StaffRole {
  return role === 'super_admin' || role === 'school_admin' || role === 'teacher';
}

export function canAccessAdminEndpoint(
  role: AppRole,
  resource: 'classrooms' | 'staff' | 'students_bulk_import' | 'school_state',
  method: 'GET' | 'POST' | 'PUT'
): boolean {
  if (role === 'student') {
    return resource === 'school_state' && method === 'GET';
  }
  if (role === 'super_admin') return true;
  if (role === 'school_admin') {
    return true;
  }
  // role === 'teacher'
  if (resource === 'classrooms') return method === 'GET';
  if (resource === 'students_bulk_import') return method === 'POST';
  if (resource === 'school_state') return method === 'GET' || method === 'PUT';
  // Teachers cannot view or create staff accounts
  return false;
}

export function canCreateStaffWithRole(actorRole: AppRole, targetRole: StaffRole): boolean {
  if (actorRole === 'super_admin') return true;
  if (actorRole === 'school_admin') return targetRole === 'teacher';
  return false;
}

export function canUseWorksheetAnalyzer(role: AppRole): boolean {
  return isStaffRole(role);
}

/**
 * Pure RBAC check determining whether `actor` may read or mutate a given student record.
 */
export function canAccessStudentRecord(
  actor: SessionUser,
  targetStudentId: string,
  targetClassroomId: string,
  teacherScope?: TeacherScope
): boolean {
  if (actor.role === 'super_admin' || actor.role === 'school_admin') {
    return true;
  }
  if (actor.role === 'student') {
    return actor.subjectId === targetStudentId;
  }
  // actor.role === 'teacher'
  if (!teacherScope) return false;
  if (!teacherScope.classroomIds.has(targetClassroomId)) return false;

  const restrictedStudents = teacherScope.studentRestrictions.get(targetClassroomId);
  if (restrictedStudents === null || restrictedStudents === undefined) {
    return true;
  }
  return restrictedStudents.has(targetStudentId);
}

export function canManageClassroom(
  actor: SessionUser,
  targetClassroomId: string,
  teacherScope?: TeacherScope
): boolean {
  if (actor.role === 'super_admin' || actor.role === 'school_admin') return true;
  if (actor.role === 'teacher') {
    return Boolean(teacherScope?.classroomIds.has(targetClassroomId));
  }
  return false;
}

interface HomeroomRow {
  id: string;
}

interface AccessRow {
  classroom_id: string;
  student_ids_json: string | null;
}

export async function getTeacherScope(db: D1Database, userId: string): Promise<TeacherScope> {
  const classroomIds = new Set<string>();
  const studentRestrictions = new Map<string, Set<string> | null>();

  const owned = await db
    .prepare(`SELECT id FROM classrooms WHERE teacher_id = ?`)
    .bind(userId)
    .all<HomeroomRow>();

  for (const row of owned.results || []) {
    classroomIds.add(row.id);
    // Homeroom teacher has full access to all students in their classroom
    studentRestrictions.set(row.id, null);
  }

  const delegated = await db
    .prepare(`SELECT classroom_id, student_ids_json FROM teacher_classroom_access WHERE user_id = ?`)
    .bind(userId)
    .all<AccessRow>();

  for (const row of delegated.results || []) {
    classroomIds.add(row.classroom_id);
    if (studentRestrictions.get(row.classroom_id) === null) {
      // Already has unrestricted access as homeroom teacher
      continue;
    }
    if (!row.student_ids_json) {
      studentRestrictions.set(row.classroom_id, null);
      continue;
    }
    try {
      const parsed = JSON.parse(row.student_ids_json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existing = studentRestrictions.get(row.classroom_id) || new Set<string>();
        for (const sid of parsed) {
          if (typeof sid === 'string') existing.add(sid);
        }
        studentRestrictions.set(row.classroom_id, existing);
      } else {
        studentRestrictions.set(row.classroom_id, null);
      }
    } catch {
      studentRestrictions.set(row.classroom_id, null);
    }
  }

  return { classroomIds, studentRestrictions };
}

export async function requireAuth(
  env: Env,
  request: Request,
  allowedRoles?: readonly AppRole[]
): Promise<{ user: SessionUser } | { response: Response }> {
  const user = await getAuthenticatedSession(env.DB, request);
  if (!user) {
    return {
      response: errorResponse('נדרשת התחברות למערכת.', 401, 'UNAUTHORIZED'),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      response: errorResponse('אין הרשאה לבצע פעולה זו.', 403, 'FORBIDDEN'),
    };
  }
  return { user };
}
