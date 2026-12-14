import type {
  AvatarConfig,
  CloudStaffRole,
  Gender,
  GenderTrack,
  StudentProfile,
} from '../types/models';

export interface CloudSessionUser {
  subjectType: 'staff' | 'student';
  subjectId: string;
  role: CloudStaffRole | 'student';
  displayName: string;
  schoolId: string;
  email?: string;
  staffSpecialty?: 'homeroom' | 'ulpan' | 'admin';
  classroomId?: string;
  gender?: Gender;
}

export interface CloudClassroomDTO {
  id: string;
  schoolId?: string;
  name: string;
  gradeLabel: string;
  genderTrack: GenderTrack;
  joinCode: string;
  chumash: string;
  teacherId?: string | null;
  createdAt?: string;
}

export interface CloudRosterStudentDTO {
  id: string;
  displayName: string;
  gender: Gender;
  pinType: 'digits' | 'symbols';
  avatar?: Partial<AvatarConfig>;
}

export interface CloudStudentDTO {
  id: string;
  classroomId: string;
  displayName: string;
  gender: Gender;
  pinType: 'digits' | 'symbols';
  state: Partial<StudentProfile>;
  updatedAt: string;
}

export interface CloudStaffDTO {
  id: string;
  schoolId: string;
  email: string;
  displayName: string;
  role: CloudStaffRole;
  staffSpecialty: 'homeroom' | 'ulpan' | 'admin';
  isActive: boolean;
  createdAt: string;
  classroomAccess: Array<{ classroomId: string; studentIds: string[] | null }>;
}

export interface AuthStatusResponse {
  initialized: boolean;
  schoolName: string;
  stream: string;
}

export interface AuthMeResponse {
  authenticated: boolean;
  initialized: boolean;
  school: { id: string; name: string; stream: string };
  user?: CloudSessionUser;
  classroom?: CloudClassroomDTO;
  student?: CloudStudentDTO;
}

export class CloudApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  const contentType = res.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    throw new CloudApiError('שרת הענן אינו זמין בסביבה זו.', res.status || 503, 'NON_JSON_RESPONSE');
  }

  const data = (await res.json()) as { error?: string; code?: string } & T;
  if (!res.ok) {
    throw new CloudApiError(data.error || `שגיאת שרת (${res.status})`, res.status, data.code);
  }
  return data;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return apiJson<AuthStatusResponse>('/api/auth/status');
}

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  return apiJson<AuthMeResponse>('/api/auth/me');
}

export async function bootstrapSuperAdmin(payload: {
  email: string;
  displayName: string;
  password: string;
  bootstrapSecret: string;
  schoolName?: string;
}): Promise<{ ok: true; user: CloudSessionUser }> {
  return apiJson('/api/auth/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginStaff(
  email: string,
  password: string
): Promise<{ ok: true; user: CloudSessionUser }> {
  return apiJson('/api/auth/staff-login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function lookupClassroomByCode(
  joinCode: string
): Promise<{ classroom: CloudClassroomDTO; students: CloudRosterStudentDTO[] }> {
  return apiJson(`/api/classrooms/lookup?code=${encodeURIComponent(joinCode.trim())}`);
}

export async function loginStudent(payload: {
  joinCode: string;
  studentId: string;
  pin: string;
}): Promise<{
  ok: true;
  user: CloudSessionUser;
  classroom: CloudClassroomDTO;
  student: CloudStudentDTO;
}> {
  return apiJson('/api/auth/student-login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutCloudSession(): Promise<void> {
  await apiJson('/api/auth/logout', { method: 'POST' });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: true;
  delivery: 'email' | 'manual_admin' | 'contact_admin';
  message: string;
  resetPath?: string;
  resetUrl?: string;
  expiresAt?: string;
}> {
  return apiJson('/api/auth/request-reset', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string
): Promise<{ ok: true; message: string }> {
  return apiJson('/api/auth/confirm-reset', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

export async function fetchStudentState(
  studentId?: string
): Promise<{ student: CloudStudentDTO }> {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
  return apiJson(`/api/student/state${qs}`);
}

export async function saveStudentState(
  state: Partial<StudentProfile>,
  studentId?: string
): Promise<{ ok: true; studentId: string; updatedAt: string }> {
  const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
  return apiJson(`/api/student/state${qs}`, {
    method: 'PUT',
    body: JSON.stringify({ state }),
  });
}

export async function fetchAdminClassrooms(): Promise<{
  classrooms: CloudClassroomDTO[];
  students: CloudStudentDTO[];
}> {
  return apiJson('/api/admin/classrooms');
}

export async function createAdminClassroom(payload: {
  name: string;
  gradeLabel: string;
  genderTrack: GenderTrack;
  joinCode: string;
  chumash?: string;
  teacherId?: string | null;
}): Promise<{ ok: true; classroom: CloudClassroomDTO }> {
  return apiJson('/api/admin/classrooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkImportStudents(payload: {
  classroomId: string;
  csvText?: string;
  rows?: Array<{ displayName: string; gender: Gender; pin: string; pinType?: 'digits' | 'symbols' }>;
}): Promise<{ ok: true; count: number; students: CloudRosterStudentDTO[] }> {
  return apiJson('/api/admin/students/bulk-import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function resetStudentPinCloud(payload: {
  studentId: string;
  newPin: string;
  pinType?: 'digits' | 'symbols';
}): Promise<{ ok: true; studentId: string }> {
  return apiJson('/api/admin/students/reset-pin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminStaff(): Promise<{ staff: CloudStaffDTO[] }> {
  return apiJson('/api/admin/staff');
}

export async function createAdminStaff(payload: {
  email: string;
  displayName: string;
  role: CloudStaffRole;
  staffSpecialty?: 'homeroom' | 'ulpan' | 'admin';
  password: string;
  classroomIds?: string[];
}): Promise<{ ok: true; user: CloudStaffDTO }> {
  return apiJson('/api/admin/staff', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchSchoolState(): Promise<{
  schoolId: string;
  state: Record<string, unknown>;
  updatedAt: string | null;
}> {
  return apiJson('/api/school/state');
}

export async function saveSchoolState(
  state: Record<string, unknown>
): Promise<{ ok: true; updatedAt: string }> {
  return apiJson('/api/school/state', {
    method: 'PUT',
    body: JSON.stringify({ state }),
  });
}
