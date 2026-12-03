import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../http.ts';
import { body, clientError, fail, num, str, validEmail, validPassword } from '../http.ts';
import { all, ensureDb, id, nowIso, one, randomCode, run } from '../db.ts';
import {
  attachStudentProfile,
  cookieAttributes,
  createSession,
  deleteSession,
  hashPassword,
  linkParentToStudent,
  normalizeEmail,
  SESSION_COOKIE,
  userFromCookie,
  verifyPassword,
} from '../auth.ts';
import { CHAPTERS, DEMO, defaultChapterForClass } from '../curriculum.ts';

const auth = new Hono<AppEnv>();

function publicUser(user: { id: string; role: string; name: string; email: string; is_demo: number }) {
  return { id: user.id, role: user.role, name: user.name, email: user.email, isDemo: !!user.is_demo };
}

async function sessionCookie(c: any, token: string) {
  setCookie(c, SESSION_COOKIE, token, { path: '/', httpOnly: true, sameSite: 'Lax', maxAge: 14 * 24 * 3600, secure: new URL(c.req.url).protocol === 'https:' });
}

auth.post('/register', async (c) => {
  try {
    await ensureDb(c.env.DB);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const name = str(payload.name, 80);
    const email = normalizeEmail(str(payload.email, 160));
    const password = typeof payload.password === 'string' ? payload.password : '';
    const role = str(payload.role, 20);
    if (name.length < 2) return fail(c, 422, 'Please enter your full name.');
    if (!validEmail(email)) return fail(c, 422, 'Please enter a valid email address.');
    if (!validPassword(password)) return fail(c, 422, 'Password must be at least 8 characters.');
    if (!['student', 'teacher', 'parent'].includes(role)) return fail(c, 422, 'Choose a valid role.');

    const existing = await one(c.env.DB, 'SELECT id FROM users WHERE email = ?', email);
    if (existing) return fail(c, 409, 'An account with this email already exists.');

    const userId = id('user');
    const hash = await hashPassword(password);
    const createdAt = nowIso();
    await run(c.env.DB, 'INSERT INTO users (id, role, name, email, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)', userId, role, name, email, hash, createdAt);

    let info: Record<string, unknown> = {};

    if (role === 'student') {
      const classLevel = Math.min(12, Math.max(5, num(payload.classLevel) ?? 8));
      const board = ['CBSE', 'ICSE', 'State Board'].includes(str(payload.board, 20)) ? str(payload.board, 20) : 'CBSE';
      // Without an explicit choice, a student starts on the chapter written for
      // their class level so the first diagnostic is real, not empty.
      const targetChapterId = CHAPTERS.find((ch) => ch.id === str(payload.targetChapterId, 40))?.id ?? defaultChapterForClass(classLevel);
      const prefs = ['stepwise', 'visual', 'text', 'audio'];
      const learningPref = prefs.includes(str(payload.learningPref, 20)) ? str(payload.learningPref, 20) : 'stepwise';
      const language = ['en', 'hi', 'kn', 'te', 'ta'].includes(str(payload.language, 5)) ? str(payload.language, 5) : 'en';
      let linkCode = `PL-${randomCode(6)}`;
      for (let attempt = 0; attempt < 5; attempt++) {
        const clash = await one(c.env.DB, 'SELECT 1 AS x FROM student_profiles WHERE link_code = ?', linkCode);
        if (!clash) break;
        linkCode = `PL-${randomCode(6)}`;
      }
      await attachStudentProfile(c.env.DB, userId, { classLevel, board, targetChapterId, learningPref, language, linkCode });
      const joinCode = str(payload.joinCode, 20).toUpperCase();
      if (joinCode) {
        const cls = await one<{ id: string }>(c.env.DB, 'SELECT id FROM classes WHERE UPPER(join_code) = ?', joinCode);
        if (cls) {
          await run(c.env.DB, 'INSERT OR IGNORE INTO class_members (class_id, student_id, created_at) VALUES (?, ?, ?)', cls.id, userId, createdAt);
          info.classJoined = true;
        } else {
          info.classJoined = false;
          info.joinCodeWarning = 'No class matched that join code, so you were not added to a class.';
        }
      }
      info.linkCode = linkCode;
    } else if (role === 'teacher') {
      await run(c.env.DB, 'INSERT INTO teacher_profiles (user_id, school, subject) VALUES (?, ?, ?)', userId, str(payload.school, 120) || null, str(payload.subject, 60) || 'Mathematics');
    } else {
      await run(c.env.DB, 'INSERT INTO parent_profiles (user_id, relation) VALUES (?, ?)', userId, str(payload.relation, 40) || null);
      const childCode = str(payload.childCode, 40);
      if (childCode) info.linkedChild = await linkParentToStudent(c.env.DB, userId, childCode);
    }

    const session = await createSession(c.env.DB, userId);
    await sessionCookie(c, session.token);
    return c.json({ user: publicUser({ id: userId, role, name, email, is_demo: 0 }), info }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

auth.post('/login', async (c) => {
  try {
    await ensureDb(c.env.DB);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const email = normalizeEmail(str(payload.email, 160));
    const password = typeof payload.password === 'string' ? payload.password : '';
    const user = await one<{ id: string; role: string; name: string; email: string; password_hash: string; is_demo: number }>(
      c.env.DB,
      'SELECT id, role, name, email, password_hash, is_demo FROM users WHERE email = ?',
      email,
    );
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return fail(c, 401, 'Email or password is incorrect.');
    }
    const session = await createSession(c.env.DB, user.id);
    await sessionCookie(c, session.token);
    return c.json({ user: publicUser(user) });
  } catch (error) {
    return clientError(c, error);
  }
});

auth.post('/logout', async (c) => {
  try {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) await deleteSession(c.env.DB, token);
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

auth.get('/me', async (c) => {
  try {
    await ensureDb(c.env.DB);
    const user = c.get('user');
    if (!user) return fail(c, 401, 'Not signed in');
    const profile = await one(c.env.DB, 'SELECT * FROM student_profiles WHERE user_id = ?', user.id);
    const teacherProfile = await one(c.env.DB, 'SELECT * FROM teacher_profiles WHERE user_id = ?', user.id);
    const parentProfile = await one(c.env.DB, 'SELECT * FROM parent_profiles WHERE user_id = ?', user.id);
    return c.json({ user: publicUser(user), profile: profile ?? teacherProfile ?? parentProfile ?? null });
  } catch (error) {
    return clientError(c, error);
  }
});

auth.get('/demo-accounts', async (c) => {
  try {
    await ensureDb(c.env.DB);
    const users = await all<{ role: string; name: string; email: string }>(
      c.env.DB,
      "SELECT role, name, email FROM users WHERE is_demo = 1 AND id IN ('u_aarav','u_teacher','u_parent') ORDER BY CASE role WHEN 'student' THEN 1 WHEN 'teacher' THEN 2 ELSE 3 END",
    );
    return c.json({ accounts: users, password: DEMO.password, chapterId: DEMO.chapterId });
  } catch (error) {
    return clientError(c, error);
  }
});

export default auth;
