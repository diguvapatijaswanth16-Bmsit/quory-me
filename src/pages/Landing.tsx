import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mascot } from '../components/Mascot';
import { Icon } from '../components/icons';
import { Button, Card, Chip } from '../components/ui';
import { useAuth } from '../lib/auth';
import { get } from '../lib/api';

const FLOW = [
  { title: 'Identify the mistake', detail: 'Every answer is validated mathematically, not guessed.', icon: 'target' },
  { title: 'Find the missing foundation', detail: 'A structured prerequisite map links the slip to the concept behind it.', icon: 'map' },
  { title: 'Build a learning path', detail: 'Only the foundations you actually need, in the right order.', icon: 'book' },
  { title: 'Teach and practise', detail: 'Explanations, examples and difficulty adapt to you.', icon: 'sparkles' },
  { title: 'Reassess', detail: 'A comparable assessment checks whether the gap really closed.', icon: 'clipboard' },
  { title: 'Measure real improvement', detail: 'Scores come from your responses — never from a demo number.', icon: 'chart' },
];

const PORTALS = [
  {
    role: 'Student',
    colour: 'from-brand-600 to-indigo-500',
    icon: 'dashboard',
    points: ['Adaptive diagnostic', 'Knowledge-gap map', 'Personalised lessons', 'AI tutor & quizzes', 'Study planner & badges'],
  },
  {
    role: 'Teacher',
    colour: 'from-indigo-500 to-sky-500',
    icon: 'users',
    points: ['Class & student management', 'Concept-wise difficulties', 'Students needing support', 'Assign lessons & checks', 'Data-backed recommendations'],
  },
  {
    role: 'Parent',
    colour: 'from-violet-500 to-fuchsia-500',
    icon: 'home',
    points: ['Linked child only', 'Plain-language summaries', 'Strong & weak concepts', 'Completed lessons', 'Home revision activities'],
  },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [demo, setDemo] = useState<{ accounts: { role: string; name: string; email: string }[]; password: string } | null>(null);

  useEffect(() => {
    if (user) navigate(`/${user.role}`, { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    get<{ accounts: { role: string; name: string; email: string }[]; password: string }>('/auth/demo-accounts')
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-brand-50 via-brand-50/40 to-white" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <Mascot size={42} />
          <div>
            <p className="text-[17px] leading-tight font-extrabold tracking-tight text-ink">Quory me</p>
            <p className="text-[10px] font-bold tracking-[0.16em] text-brand-600 uppercase">AI 2.0</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 sm:flex">
          <a href="#problem" className="hover:text-brand-700">
            The problem
          </a>
          <a href="#engine" className="hover:text-brand-700">
            Diagnostic engine
          </a>
          <a href="#portals" className="hover:text-brand-700">
            Portals
          </a>
          <a href="#demo" className="hover:text-brand-700">
            Live demo
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/register">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
              Create account
            </Button>
          </Link>
          <Link to="/login">
            <Button size="sm" icon="arrow">
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <section className="relative mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="fade-up">
            <Chip tone="brand" className="border border-brand-200">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Innovate India Hackathon 2026 · Round 2 prototype
            </Chip>
            <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              Every mistake has a reason.
              <span className="mt-2 block bg-gradient-to-r from-brand-700 via-brand-500 to-indigo-500 bg-clip-text text-transparent">
                Find the missing foundation.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
              Quory me diagnoses the earlier concept behind a wrong answer, builds a personalised path back to it, teaches it, then
              reassesses — so improvement is measured, not assumed.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/login?demo=student">
                <Button size="lg" icon="arrow">
                  Try the live demo
                </Button>
              </Link>
              <a href="#engine">
                <Button size="lg" variant="secondary">
                  See how diagnosis works
                </Button>
              </a>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-4 w-4 text-emerald-500" /> Deterministic maths validation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-4 w-4 text-emerald-500" /> Evidence-backed diagnoses
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-4 w-4 text-emerald-500" /> Role-secured records
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-8 rounded-[3rem] bg-gradient-to-br from-brand-200/60 to-indigo-200/40 blur-3xl" />
            <div className="relative flex justify-center">
              <Mascot size={280} waving speech="I don't just mark answers — I look for the concept underneath." />
            </div>
            <div className="card absolute -top-2 right-0 w-56 p-3.5 shadow-lg sm:right-2">
              <p className="text-[10px] font-bold tracking-wide text-rose-500 uppercase">Diagnosis</p>
              <p className="mt-1 text-sm font-bold text-ink">Negative signs in brackets</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rose-100">
                <div className="h-full w-[80%] rounded-full bg-rose-500" />
              </div>
              <p className="mt-1 text-[11px] text-muted">80% confidence · confirmed by a probe</p>
            </div>
            <div className="card absolute bottom-0 left-0 w-52 p-3.5 shadow-lg">
              <p className="text-[10px] font-bold tracking-wide text-emerald-600 uppercase">Measured change</p>
              <div className="mt-1 flex items-end gap-2">
                <span className="text-2xl font-extrabold text-ink">60%</span>
                <Icon name="arrow" className="mb-1.5 h-4 w-4 text-slate-400" />
                <span className="text-2xl font-extrabold text-emerald-600">90%</span>
              </div>
              <p className="text-[11px] text-muted">Initial → reassessment</p>
            </div>
          </div>
        </div>
      </section>

      <section id="problem" className="border-y border-line bg-mist/70 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <Chip tone="brand">The problem</Chip>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              A Class 8 student cannot solve a linear equation. Why?
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
              Traditional systems reteach the current chapter. But the cause is often three years earlier: a negative sign lost in a bracket, a
              fraction that was never fully understood, or the idea that an equation is a balance.
            </p>
            <div className="mt-6 grid gap-3">
              {[
                ['What most platforms see', 'An incorrect answer on 3x − 5 = 16.'],
                ['What Quory me sees', 'The student moved −5 without changing its sign, then confirmed the same slip on a bracket question.'],
                ['What we do next', 'Rebuild negative signs and distribution first, then return to the equation.'],
              ].map(([label, detail], index) => (
                <div key={label} className="card flex gap-3 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{index + 1}</span>
                  <div>
                    <p className="text-sm font-bold text-ink">{label}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Concept prerequisite map</p>
              <Chip tone="rose">Gap found</Chip>
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { name: 'Fractions', state: 'Strong', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                { name: 'Negative numbers', state: 'Needs practice', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
                { name: 'Distributive property', state: 'Strong', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                { name: 'Negative signs in brackets', state: 'Weak · 80% confidence', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
                { name: 'Linear equations in one variable', state: 'In progress', tone: 'bg-brand-50 text-brand-700 border-brand-200' },
              ].map((concept, index) => (
                <div key={concept.name} className="flex items-center gap-3" style={{ marginLeft: index === 3 ? 18 : 0 }}>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                  <div className={`flex flex-1 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${concept.tone}`}>
                    <span className="text-sm font-semibold">{concept.name}</span>
                    <span className="text-[11px] font-bold whitespace-nowrap">{concept.state}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs leading-relaxed text-muted">
              Colour and percentages come from recorded answers. A concept stays grey until there is evidence.
            </p>
          </div>
        </div>
      </section>

      <section id="engine" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <Chip tone="brand">Core innovation</Chip>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">A diagnosis engine, not a chatbot</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
            Answers are checked with exact fractions and algebraic equivalence. Each wrong answer is matched against known misconceptions and
            mapped to a prerequisite concept. When the evidence is thin, the engine asks one more question before recording a gap.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FLOW.map((step, index) => (
            <Card key={step.title} className="card-pad">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon name={step.icon} />
                </div>
                <span className="text-xs font-bold text-slate-300">0{index + 1}</span>
              </div>
              <p className="mt-4 text-sm font-bold text-ink">{step.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.detail}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="portals" className="border-y border-line bg-mist/70 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Chip tone="brand">Three portals</Chip>
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">One student record, three appropriate views</h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">Access is role-based: students see only their own work, teachers only their classes, parents only their linked child.</p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {PORTALS.map((portal) => (
              <Card key={portal.role} className="card-pad">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${portal.colour} text-white`}>
                  <Icon name={portal.icon} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink">{portal.role} portal</h3>
                <ul className="mt-3 space-y-2">
                  {portal.points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                      {point}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Chip tone="brand">Reproducible demonstration</Chip>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Run the full story in about eight minutes</h2>
            <ol className="mt-5 grid gap-2.5 text-sm text-slate-700 sm:grid-cols-2">
              {[
                'Sign in as Aarav (Class 8).',
                'Start the linear-equations diagnostic.',
                'Answer 3x − 5 = 16 as 11/3.',
                'The engine asks a confirmation question.',
                'Negative signs appear on the gap map.',
                'Take the recommended foundation lesson.',
                'Ask me to explain it more simply.',
                'Start the reassessment and compare.',
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <Link to="/login?demo=student" className="mt-5 inline-block">
              <Button size="lg" icon="arrow">
                Open the student demo
              </Button>
            </Link>
          </div>
          <Card className="p-5">
            <p className="text-sm font-bold text-ink">Demo accounts</p>
            <p className="mt-1 text-xs text-muted">All data below is fictional demo data. Reset Aarav's records any time from his dashboard.</p>
            <div className="mt-4 space-y-3">
              {['student', 'teacher', 'parent'].map((role) => {
                const account = demo?.accounts.find((a) => a.role === role);
                return (
                  <div key={role} className="rounded-xl border border-line bg-mist/60 p-3">
                    <p className="text-[10px] font-bold tracking-wider text-brand-600 uppercase">{role}</p>
                    <p className="text-sm font-semibold text-ink">{account?.name ?? '—'}</p>
                    <p className="font-mono text-xs text-muted">{account?.email ?? '—'}</p>
                  </div>
                );
              })}
              <div className="rounded-xl border border-dashed border-brand-200 bg-brand-50/60 p-3">
                <p className="text-[10px] font-bold tracking-wider text-brand-600 uppercase">Shared password</p>
                <p className="font-mono text-sm font-semibold text-ink">{demo?.password ?? 'Demo@2026'}</p>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-muted">
              Teacher and parent views read the same database, so progress you create as Aarav appears there immediately.
            </p>
          </Card>
        </div>
      </section>

      <footer className="border-t border-line bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <Mascot size={28} />
            <span>Quory me 2.0 · Every mistake has a reason.</span>
          </div>
          <span>Built for Innovate India Hackathon 2026 · Demonstration data is fictional.</span>
        </div>
      </footer>
    </div>
  );
}
