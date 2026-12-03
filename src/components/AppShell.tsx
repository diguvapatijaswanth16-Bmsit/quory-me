import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { post } from '../lib/api';
import { LANGUAGES, TUTOR_COPY, isLanguageCode, type LanguageCode } from '../lib/languages';
import { useInterfaceLanguage } from '../lib/interface-i18n';
import { LanguageContext } from '../lib/language';
import { Icon } from './icons';
import { Mascot } from './Mascot';
import { Avatar, Button, cn } from './ui';

const NAV: Record<string, { to: string; label: string; icon: string; end?: boolean }[]> = {
  student: [
    { to: '/student', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/student/assessments', label: 'Diagnostic & quizzes', icon: 'clipboard' },
    { to: '/student/checkin', label: 'Learning check-in', icon: 'alert' },
    { to: '/student/map', label: 'Knowledge gap map', icon: 'map' },
    { to: '/student/lessons', label: 'Foundation lessons', icon: 'book' },
    { to: '/student/topics', label: 'Learn topics', icon: 'book' },
    { to: '/student/tutor', label: 'Ask me (AI tutor)', icon: 'sparkles' },
    { to: '/student/progress', label: 'Progress & improvement', icon: 'chart' },
    { to: '/student/planner', label: 'Study planner', icon: 'calendar' },
    { to: '/student/achievements', label: 'Achievements', icon: 'trophy' },
  ],
  teacher: [
    { to: '/teacher', label: 'Class overview', icon: 'dashboard', end: true },
    { to: '/teacher', label: 'Student support', icon: 'users' },
    { to: '/teacher', label: 'Assignments', icon: 'clipboard' },
  ],
  parent: [{ to: '/parent', label: "Child's progress", icon: 'dashboard', end: true }],
};

const ROLE_LABEL = { student: 'Student', teacher: 'Teacher', parent: 'Parent' };

export function AppShell() {
  const { user, logout, profile, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const savedLanguage: LanguageCode = isLanguageCode(profile?.language) ? profile.language : 'en';
  const [language, setLanguage] = useState<LanguageCode>(savedLanguage);

  useInterfaceLanguage(language);

  React.useEffect(() => {
    setLanguage(savedLanguage);
  }, [savedLanguage]);

  async function changeLanguage(next: LanguageCode) {
    setLanguage(next);
    try {
      await post('/student/language', { language: next });
      await refresh();
    } catch {
      // The tutor page surfaces the error in context; the selector keeps the
      // previous saved value on the next profile load.
    }
  }

  React.useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  if (!user) return null;
  const items = NAV[user.role] ?? [];

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to={`/${user.role}`} className="flex items-center gap-2.5 px-3 py-1">
        <Mascot size={40} />
        <div>
          <p className="text-[15px] leading-tight font-extrabold tracking-tight text-ink">Quory me</p>
          <p className="text-[10px] font-bold tracking-[0.12em] text-brand-600 uppercase">AI 2.0</p>
        </div>
      </Link>

      <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/70 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.name} className="h-9 w-9" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-[11px] font-medium text-muted">{ROLE_LABEL[user.role]} portal</p>
          </div>
        </div>
        {user.isDemo ? (
          <p className="mt-2 rounded-lg bg-white/80 px-2 py-1 text-[10px] font-bold tracking-wide text-brand-700 uppercase">Fictional demo account</p>
        ) : null}
        {user.role === 'student' ? (
          <div className="mt-3">
            <label htmlFor="shell-language" className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {TUTOR_COPY[language].menuLanguage}
            </label>
            <select
              id="shell-language"
              className="input mt-1 py-1.5 text-xs"
              value={language}
              onChange={(event) => {
                if (isLanguageCode(event.target.value)) void changeLanguage(event.target.value);
              }}
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.native}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <nav className="mt-5 flex-1 space-y-1" aria-label="Main navigation">
        {items.map((item, index) => (
          <NavLink
            key={`${item.label}-${index}`}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cn('sidebar-link', isActive && item.end !== false ? 'sidebar-link-active' : '')}
          >
            <Icon name={item.icon} className="h-[18px] w-[18px]" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 border-t border-line pt-4">
        <button
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="sidebar-link w-full"
        >
          <Icon name="logout" className="h-[18px] w-[18px]" />
          Sign out
        </button>
        <p className="mt-3 px-1 text-[10px] leading-relaxed text-slate-400">
          Quory me 2.0 · Prototype for Innovate India Hackathon 2026. Student records are private to each linked account.
        </p>
      </div>
    </div>
  );

  return (
    <LanguageContext.Provider value={language}>
    <div className="min-h-screen bg-mist lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-white px-3 py-5 lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to={`/${user.role}`} className="flex items-center gap-2">
          <Mascot size={32} />
          <span className="text-sm font-extrabold text-ink">Quory me</span>
        </Link>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label="Open menu" icon="menu">
          Menu
        </Button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-white px-3 py-5 shadow-2xl">
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu">
              <Icon name="close" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      {user.role === 'student' && !location.pathname.startsWith('/student/tutor') ? (
        <Link
          to="/student/tutor"
          aria-label="Ask me, the AI tutor"
          title="Ask me"
          className="fixed right-5 bottom-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 transition hover:-translate-y-0.5 hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 sm:right-7 sm:bottom-7"
        >
          <Icon name="sparkles" className="h-6 w-6" />
        </Link>
      ) : null}
    </div>
    </LanguageContext.Provider>
  );
}
