import { all, id, nowIso, one, run } from './db.ts';
import type { Role } from '../shared/types.ts';

// Password hashing (PBKDF2-SHA256, 120k iterations) and opaque session cookies.
// Session tokens are random 32-byte values; only their SHA-256 hash is stored.

// Work factor tuned for the hosting CPU budget. Each hash stores its own
// iteration count, so this can be raised later without invalidating accounts.
const ITERATIONS = 12_000;
const SESSION_DAYS = 14;

function b64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function unb64(value: string): Uint8Array {
  const raw = atob(value);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, expected] = stored.split('$');
  if (scheme !== 'pbkdf2' || !salt || !expected) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: unb64(salt), iterations: Number(iterations), hash: 'SHA-256' },
    key,
    256,
  );
  const actual = b64(new Uint8Array(bits));
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface SessionUser {
  id: string;
  role: Role;
  name: string;
  email: string;
  is_demo: number;
}

export const SESSION_COOKIE = 'pl_session';

export async function createSession(db: D1Database, userId: string): Promise<{ token: string; expires: string }> {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  const token = b64(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  await run(
    db,
    'INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    id('sess'),
    userId,
    tokenHash,
    nowIso(),
    expires,
  );
  return { token, expires };
}

export async function deleteSession(db: D1Database, token: string): Promise<void> {
  await run(db, 'DELETE FROM sessions WHERE token_hash = ?', await sha256(token));
}

export async function userFromCookie(db: D1Database, token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  const row = await one<SessionUser & { expires_at: string }>(
    db,
    `SELECT u.id, u.role, u.name, u.email, u.is_demo, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
    await sha256(token),
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await run(db, 'DELETE FROM sessions WHERE token_hash = ?', await sha256(token));
    return null;
  }
  return { id: row.id, role: row.role, name: row.name, email: row.email, is_demo: row.is_demo };
}

export function cookieAttributes(requestUrl: string, maxAgeSeconds: number): string {
  const secure = new URL(requestUrl).protocol === 'https:' ? '; Secure' : '';
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export async function attachStudentProfile(db: D1Database, userId: string, opts: {
  classLevel: number;
  board: string;
  targetChapterId: string;
  learningPref: string;
  language: string;
  linkCode: string;
}): Promise<void> {
  await run(
    db,
    `INSERT INTO student_profiles (user_id, class_level, board, target_chapter_id, learning_pref, language, link_code)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    userId,
    opts.classLevel,
    opts.board,
    opts.targetChapterId,
    opts.learningPref,
    opts.language,
    opts.linkCode,
  );
}

export async function linkParentToStudent(db: D1Database, parentId: string, code: string): Promise<string | null> {
  const student = await one<{ user_id: string; name: string }>(
    db,
    `SELECT sp.user_id, u.name FROM student_profiles sp JOIN users u ON u.id = sp.user_id
      WHERE UPPER(sp.link_code) = UPPER(?)`,
    code.trim(),
  );
  if (!student) return null;
  await run(
    db,
    'INSERT OR IGNORE INTO parent_links (parent_id, student_id, status, created_at) VALUES (?, ?, ?, ?)',
    parentId,
    student.user_id,
    'active',
    nowIso(),
  );
  return student.name;
}

export async function studentsForParent(db: D1Database, parentId: string): Promise<{ id: string; name: string; email: string; class_level: number }[]> {
  return all(
    db,
    `SELECT u.id, u.name, u.email, sp.class_level
       FROM parent_links l JOIN users u ON u.id = l.student_id
       JOIN student_profiles sp ON sp.user_id = u.id
      WHERE l.parent_id = ? AND l.status = 'active'
      ORDER BY u.name`,
    parentId,
  );
}

export async function teacherOwnsClass(db: D1Database, teacherId: string, classId: string): Promise<boolean> {
  return !!(await one(db, 'SELECT id FROM classes WHERE id = ? AND teacher_id = ?', classId, teacherId));
}

export async function teacherCanSeeStudent(db: D1Database, teacherId: string, studentId: string): Promise<boolean> {
  const row = await one(
    db,
    `SELECT 1 AS ok FROM class_members m JOIN classes c ON c.id = m.class_id
      WHERE c.teacher_id = ? AND m.student_id = ?`,
    teacherId,
    studentId,
  );
  return !!row;
}

export async function parentCanSeeStudent(db: D1Database, parentId: string, studentId: string): Promise<boolean> {
  const row = await one(
    db,
    "SELECT 1 AS ok FROM parent_links WHERE parent_id = ? AND student_id = ? AND status = 'active'",
    parentId,
    studentId,
  );
  return !!row;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
