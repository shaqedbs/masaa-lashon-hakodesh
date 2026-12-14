export type StaffRole = 'super_admin' | 'school_admin' | 'teacher';
export type AppRole = StaffRole | 'student';
export type StaffSpecialty = 'homeroom' | 'ulpan' | 'admin';
export type GenderTrack = 'boys' | 'girls' | 'mixed';
export type StudentGender = 'male' | 'female';
export type PinType = 'digits' | 'symbols';

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: Record<string, unknown>;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface Env {
  DB: D1Database;
  BOOTSTRAP_SECRET?: string;
  GEMINI_API_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  APP_ORIGIN?: string;
}

export interface PagesContext<P extends string = string> {
  request: Request;
  env: Env;
  params: Record<P, string | string[]>;
  waitUntil(promise: Promise<unknown>): void;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
}

export type PagesFunctionHandler<P extends string = string> = (
  context: PagesContext<P>
) => Response | Promise<Response>;

export interface SessionUser {
  subjectType: 'staff' | 'student';
  subjectId: string;
  role: AppRole;
  displayName: string;
  schoolId: string;
  email?: string;
  staffSpecialty?: StaffSpecialty;
  classroomId?: string;
  gender?: StudentGender;
}

export interface TeacherScope {
  classroomIds: Set<string>;
  /**
   * Maps classroom_id -> allowed student_ids set (if restricted to a specific subset of students),
   * or null if the teacher has access to all students in that classroom.
   */
  studentRestrictions: Map<string, Set<string> | null>;
}
