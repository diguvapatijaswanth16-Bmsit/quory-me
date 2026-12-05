import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { ensureDb, type Env } from './db.ts';
import { SESSION_COOKIE, userFromCookie } from './auth.ts';
import type { AppEnv } from './http.ts';
import authRoutes from './routes/auth.ts';
import studentRoutes from './routes/student.ts';
import teacherRoutes from './routes/teacher.ts';
import parentRoutes from './routes/parent.ts';
import { CHAPTERS, CONCEPTS, QUESTIONS, SUBJECTS } from './curriculum.ts';

const app = new Hono<AppEnv>();

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const tutorAttempts = new Map<string, { count: number; resetAt: number }>();

function rateLimit(store: Map<string, { count: number; resetAt: number }>, key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

// ---------------------------------- security ----------------------------------

/**
 * Browsers set Sec-Fetch-Site themselves and page scripts cannot forge it, so it
 * is the reliable same-origin signal when the app is served through a preview
 * proxy whose forwarded Host no longer matches the Origin the page reports.
 * Requests without that header (server-side tests, curl) fall back to comparing
 * the Origin host with the request host.
 */
function sameOriginRequest(req: { header: (name: string) => string | undefined }): boolean {
  const fetchSite = req.header('sec-fetch-site');
  if (fetchSite) return fetchSite === 'same-origin' || fetchSite === 'none';
  const origin = req.header('origin');
  if (!origin) return true;
  const host = req.header('x-forwarded-host') ?? req.header('host');
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}

app.use('/api/*', async (c, next) => {
  const method = c.req.method;
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    if (!sameOriginRequest(c.req)) {
      return c.json({ error: 'Cross-origin request blocked.' }, 403);
    }
    const hasBody = (c.req.header('content-length') ?? '0') !== '0' || !!c.req.header('transfer-encoding');
    const contentType = c.req.header('content-type') ?? '';
    if (hasBody && !contentType.includes('application/json')) {
      return c.json({ error: 'Requests must be sent as JSON.' }, 415);
    }
  }
  await next();
});

app.use('/api/*', async (c, next) => {
  try {
    await ensureDb(c.env.DB);
  } catch (error) {
    console.error('database init failed', error);
    return c.json({ error: 'The learning database is not available right now. Please retry shortly.' }, 503);
  }
  await next();
});

app.use('/api/*', async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    try {
      const user = await userFromCookie(c.env.DB, token);
      if (user) c.set('user', user);
    } catch (error) {
      console.error('session lookup failed', error);
    }
  }
  await next();
});

function roleGuard(role: 'student' | 'teacher' | 'parent') {
  return async (c: any, next: any) => {
    const user = c.get('user');
    if (!user) return c.json({ error: 'Sign in required.' }, 401);
    if (user.role !== role) return c.json({ error: `This area is only available to ${role} accounts.` }, 403);
    await next();
  };
}

app.use('/api/student/*', roleGuard('student'));
app.use('/api/teacher/*', roleGuard('teacher'));
app.use('/api/parent/*', roleGuard('parent'));

app.post('/api/auth/login', async (c, next) => {
  const ip = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for') ?? 'local';
  if (!rateLimit(loginAttempts, ip, 15, 60_000)) {
    return c.json({ error: 'Too many sign-in attempts. Wait a minute and try again.' }, 429);
  }
  await next();
});

app.post('/api/student/tutor', async (c, next) => {
  const user = c.get('user');
  if (user && !rateLimit(tutorAttempts, user.id, 25, 60_000)) {
    return c.json({ error: 'The tutor needs a moment — try again in a minute.' }, 429);
  }
  await next();
});

// ----------------------------------- routes -----------------------------------

app.get('/api/health', (c) => c.json({ ok: true, ai: c.env.OPENAI_API_KEY ? 'provider-configured' : 'built-in-engine' }));

app.get('/api/curriculum', (c) =>
  c.json({
    subjects: SUBJECTS,
    chapters: CHAPTERS.map((ch) => ({
      id: ch.id,
      name: ch.name,
      classLevel: ch.classLevel,
      subjectId: ch.subjectId,
      description: ch.description,
      conceptCount: CONCEPTS.filter((concept) => concept.chapterId === ch.id).length,
      questionCount: QUESTIONS.filter((q) => q.chapterId === ch.id).length,
    })),
    concepts: CONCEPTS.map((concept) => ({
      id: concept.id,
      chapterId: concept.chapterId,
      name: concept.name,
      stage: concept.stage,
      classLevel: concept.classLevel,
      summary: concept.summary,
      prerequisites: concept.prerequisites,
      lessonId: `les_${concept.id}`,
    })),
  }),
);

app.route('/api/auth', authRoutes);
app.route('/api/student', studentRoutes);
app.route('/api/teacher', teacherRoutes);
app.route('/api/parent', parentRoutes);

app.all('/api/*', (c) => c.json({ error: 'API route not found.' }, 404));

app.onError((error, c) => {
  console.error('unhandled error', error);
  if (c.req.path.startsWith('/api/')) return c.json({ error: 'Unexpected server error.' }, 500);
  return c.text('Unexpected server error', 500);
});

// Serve the built single-page app for every non-API route.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
