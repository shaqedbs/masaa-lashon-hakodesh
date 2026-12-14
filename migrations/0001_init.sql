-- Migration 0001: Initial normalized schema for Masaa Lashon Hakodesh on Cloudflare D1
-- Zero PII: contains schema definitions and a single generic default school record only.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  stream TEXT NOT NULL DEFAULT 'תתמ"ד',
  active_grades_json TEXT NOT NULL DEFAULT '["א","ב","ג","ד","ה","ו"]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL DEFAULT 'school-default' REFERENCES schools(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'school_admin', 'teacher')),
  staff_specialty TEXT NOT NULL DEFAULT 'homeroom' CHECK (staff_specialty IN ('homeroom', 'ulpan', 'admin')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS classrooms (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL DEFAULT 'school-default' REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  grade_label TEXT NOT NULL,
  gender_track TEXT NOT NULL DEFAULT 'boys' CHECK (gender_track IN ('boys', 'girls', 'mixed')),
  join_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  chumash TEXT NOT NULL DEFAULT 'שמות',
  teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'male' CHECK (gender IN ('male', 'female')),
  pin_type TEXT NOT NULL DEFAULT 'digits' CHECK (pin_type IN ('digits', 'symbols')),
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  state_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('staff', 'student')),
  subject_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'school_admin', 'teacher', 'student')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS teacher_classroom_access (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  classroom_id TEXT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  student_ids_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, classroom_id)
);

CREATE TABLE IF NOT EXISTS school_state (
  school_id TEXT PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
  state_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_school ON users(school_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_classrooms_school ON classrooms(school_id);
CREATE INDEX IF NOT EXISTS idx_classrooms_teacher ON classrooms(teacher_id);
CREATE INDEX IF NOT EXISTS idx_students_classroom ON students(classroom_id);
CREATE INDEX IF NOT EXISTS idx_sessions_subject ON sessions(subject_type, subject_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_tca_classroom ON teacher_classroom_access(classroom_id);

INSERT OR IGNORE INTO schools (id, name, stream)
VALUES ('school-default', 'מסע בארץ לשון הקודש', 'תתמ"ד');

INSERT OR IGNORE INTO school_state (school_id, state_json)
VALUES ('school-default', '{}');
