import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { Icon } from '../components/icons';
import { Alert, Button, Card, Field, cn } from '../components/ui';
import { useAuth } from '../lib/auth';
import { ApiError, get } from '../lib/api';

type DemoResponse = { accounts: { role: string; name: string; email: string }[]; password: string };

function AuthAside({ title, body }: { title: string; body: string }) {
  return (
    <div className="relative hidden lg:flex lg:flex-col lg:justify-center">
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-500" />
      <div className="relative px-9 py-10 text-white">
        <Mascot size={150} waving />
        <h2 className="mt-6 text-2xl leading-tight font-extrabold tracking-tight">{title}</h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-brand-100">{body}</p>
        <ul className="mt-6 space-y-2.5 text-sm">
          {['Diagnose the missing foundation, not just the answer', 'A gap map built from real evidence', 'Reassess and measure actual improvement'].map((point) => (
            <li key={point} className="flex items-start gap-2">
              <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [demo, setDemo] = useState<DemoResponse | null>(null);

  useEffect(() => {
    if (user) navigate(`/${user.role}`, { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    get<DemoResponse>('/auth/demo-accounts')
      .then((data) => {
        setDemo(data);
        const role = params.get('demo');
        const account = data.accounts.find((a) => a.role === role);
        if (account) setEmail(account.email);
      })
      .catch(() => setDemo(null));
  }, [params]);

  async function doLogin(nextEmail: string, nextPassword: string, roleHint?: string) {
    setError(null);
    setBusy(roleHint ?? 'form');
    try {
      const nextUser = await login(nextEmail, nextPassword);
      navigate(`/${nextUser.role}`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <Mascot size={38} />
          <span className="text-[15px] font-extrabold tracking-tight text-ink">Quory me</span>
        </Link>
        <Link to="/register" className="text-sm font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-5xl flex-1 items-stretch gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-2">
        <AuthAside title="Welcome back to your learning map." body="Sign in to see the concepts you have rebuilt, the gaps still open, and the next best step your evidence supports." />

        <Card className="my-auto p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Student, teacher and parent accounts all sign in here.</p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void doLogin(email, password);
            }}
          >
            {error ? <Alert tone="rose">{error}</Alert> : null}
            <Field label="Email">
              <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </Field>
            <Field label="Password">
              <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            </Field>
            <Button type="submit" className="w-full" size="lg" loading={busy === 'form'}>
              Sign in
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Judge demo access</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {(['student', 'teacher', 'parent'] as const).map((role) => {
              const account = demo?.accounts.find((a) => a.role === role);
              return (
                <button
                  key={role}
                  type="button"
                  disabled={!account || !!busy}
                  onClick={() => account && demo && void doLogin(account.email, demo.password, role)}
                  className={cn(
                    'rounded-xl border border-line bg-white px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50 disabled:opacity-50',
                    busy === role && 'border-brand-400 bg-brand-50',
                  )}
                >
                  <p className="text-[10px] font-bold tracking-wider text-brand-600 uppercase">{role}</p>
                  <p className="text-sm font-semibold text-ink">{account?.name.split(' ')[0] ?? '—'}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">
            Demo password: <span className="font-mono font-semibold text-ink">{demo?.password ?? 'Demo@2026'}</span>. All demo data is fictional.
          </p>
        </Card>
      </div>
    </div>
  );
}

const ROLE_TABS = [
  { id: 'student', label: 'Student' },
  { id: 'teacher', label: 'Teacher' },
  { id: 'parent', label: 'Parent' },
] as const;

export function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState<'student' | 'teacher' | 'parent'>((params.get('role') as any) ?? 'student');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    classLevel: '8',
    board: 'CBSE',
    learningPref: 'stepwise',
    language: 'en',
    joinCode: '',
    school: '',
    childCode: '',
    relation: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate(`/${user.role}`, { replace: true });
  }, [user, navigate]);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        password: form.password,
        role,
      };
      if (role === 'student') {
        payload.classLevel = Number(form.classLevel);
        payload.board = form.board;
        payload.learningPref = form.learningPref;
        payload.language = form.language;
        payload.joinCode = form.joinCode;
      }
      if (role === 'teacher') payload.school = form.school;
      if (role === 'parent') {
        payload.childCode = form.childCode;
        payload.relation = form.relation;
      }
      const nextUser = await register(payload);
      navigate(`/${nextUser.role}`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <Mascot size={38} />
          <span className="text-[15px] font-extrabold tracking-tight text-ink">Quory me</span>
        </Link>
        <Link to="/login" className="text-sm font-semibold text-brand-700 hover:underline">
          Already have an account?
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-2">
        <AuthAside
          title="Start with a short diagnostic, not a guess."
          body="Create a free profile. The diagnostic finds the exact foundation behind a wrong answer, and your map grows only from evidence."
        />

        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-muted">Choose the portal you need. You can only ever see records you are entitled to.</p>

          <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRole(tab.id)}
                className={cn('rounded-lg px-3 py-2 text-sm font-semibold transition', role === tab.id ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form className="mt-5 space-y-4" onSubmit={submit}>
            {error ? <Alert tone="rose">{error}</Alert> : null}
            {notice ? <Alert tone="emerald">{notice}</Alert> : null}
            <Field label="Full name">
              <input className="input" required value={form.name} onChange={update('name')} placeholder="e.g. Aarav Sharma" autoComplete="name" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email">
                <input className="input" type="email" required value={form.email} onChange={update('email')} placeholder="you@example.com" autoComplete="email" />
              </Field>
              <Field label="Password">
                <input className="input" type="password" required minLength={8} value={form.password} onChange={update('password')} placeholder="Minimum 8 characters" autoComplete="new-password" />
              </Field>
            </div>

            {role === 'student' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Class">
                    <select className="input" value={form.classLevel} onChange={update('classLevel')}>
                      {[6, 7, 8, 9, 10].map((level) => (
                        <option key={level} value={level}>
                          Class {level}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Board">
                    <select className="input" value={form.board} onChange={update('board')}>
                      {['CBSE', 'ICSE', 'State Board', 'AP Board'].map((board) => (
                        <option key={board}>{board}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Explanation style">
                    <select className="input" value={form.learningPref} onChange={update('learningPref')}>
                      <option value="stepwise">Step-by-step</option>
                      <option value="visual">Visual examples</option>
                      <option value="text">Short text</option>
                      <option value="audio">Audio-friendly</option>
                    </select>
                  </Field>
                  <Field label="Tutor language">
                    <select className="input" value={form.language} onChange={update('language')}>
                      <option value="en">English</option>
                      <option value="hi">Hindi</option>
                      <option value="kn">Kannada</option>
                      <option value="te">Telugu</option>
                      <option value="ta">Tamil</option>
                    </select>
                  </Field>
                </div>
                <Field label="Class join code (optional)" hint="PL6A-MATH, PL7A-MATH or PL8B-MATH join the demo classes.">
                  <input className="input uppercase" value={form.joinCode} onChange={update('joinCode')} placeholder="PL8B-MATH" />
                </Field>
                <Alert tone="slate" title="Curriculum available in this prototype">
                  Mathematics · Classes 6–8: Fractions and Decimals, Simple Equations, Linear Equations, Rational Numbers · Class 10 (AP SCERT):
                  all 14 SSC chapters, from Real Numbers to Statistics. Your first diagnostic opens on the chapter for your class.
                </Alert>
              </>
            ) : null}

            {role === 'teacher' ? (
              <>
                <Field label="School (optional)">
                  <input className="input" value={form.school} onChange={update('school')} placeholder="Sunrise Public School" />
                </Field>
                <Alert tone="slate">Teachers create classes and add students using their email or personal link code.</Alert>
              </>
            ) : null}

            {role === 'parent' ? (
              <>
                <Field label="Your child's link code (optional)" hint="The student can find this code on their dashboard. You can also link later.">
                  <input className="input uppercase" value={form.childCode} onChange={update('childCode')} placeholder="AARAV-4821" />
                </Field>
                <Field label="Your relation to the student (optional)">
                  <input className="input" value={form.relation} onChange={update('relation')} placeholder="Mother / Father / Guardian" />
                </Field>
              </>
            ) : null}

            <Button type="submit" className="w-full" size="lg" loading={busy}>
              Create account
            </Button>
            <p className="text-center text-xs leading-relaxed text-muted">
              We collect only a name, email and class details. Passwords are hashed; sessions are server-side. Demo accounts are marked as fictional.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
