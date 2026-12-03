import React from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { Button, Card, Chip, ErrorBox, Loading, ProgressBar, SectionHeading, Stat, cn } from '../../components/ui';
import { Ring } from '../../components/charts';
import { Mascot } from '../../components/Mascot';
import { formatDate } from '../../lib/format';

interface AchievementsResponse {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  streak: number;
  streakDays: { day: string; read: boolean; learned: boolean }[];
  readToday: boolean;
  activeDays: number;
  topicsRead: number;
  badges: { key: string; title: string; description: string; icon: string; earnedAt: string | null }[];
  xpLog: { amount: number; reason: string; created_at: string }[];
  stats: { lessonsCompleted: number; answersAnswered: number };
}

export default function Achievements() {
  const { data, loading, error, reload } = useApi<AchievementsResponse>('/student/achievements');

  if (loading && !data) return <Loading label="Loading achievements" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const earned = data.badges.filter((badge) => badge.earnedAt);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const weekCount = data.xpLog.filter((entry) => new Date(entry.created_at).getTime() >= weekAgo).length;
  const streakMilestones = [
    { key: 'streak_3', days: 3 },
    { key: 'streak_7', days: 7 },
    { key: 'streak_14', days: 14 },
    { key: 'streak_30', days: 30 },
  ];
  const nextMilestone = streakMilestones.find((milestone) => data.streak < milestone.days);
  const nextBadge = nextMilestone ? data.badges.find((badge) => badge.key === nextMilestone.key) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Achievements</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          XP and badges are awarded for completed learning work: assessments, foundation lessons and streaks. Opening a page never earns anything.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-600 p-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <Mascot size={92} />
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-brand-200 uppercase">Your learning level</p>
                <p className="text-3xl font-extrabold">Level {data.level}</p>
                <p className="mt-1 text-sm text-brand-100">{data.xp} XP earned in total</p>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3">
              <Ring value={data.xpIntoLevel} max={data.xpForNextLevel} size={88} thickness={8} label={`${data.xpIntoLevel}`} sub={`of ${data.xpForNextLevel} XP`} />
            </div>
          </div>
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-brand-100">
              <span>Progress to level {data.level + 1}</span>
              <span>{Math.round((data.xpIntoLevel / data.xpForNextLevel) * 100)}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (data.xpIntoLevel / data.xpForNextLevel) * 100)}%` }} />
            </div>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Stat label="Day streak" value={`🔥 ${data.streak}`} tone="amber" hint="Consecutive learning days" />
          <Stat label="Badges earned" value={`${earned.length}/${data.badges.length}`} tone="emerald" hint="Evidence-based milestones" />
          <Stat label="Answers answered" value={data.stats.answersAnswered} tone="brand" hint={`${data.stats.lessonsCompleted} lessons completed`} />
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading
          title="Day streak"
          subtitle="Read a Learn topic or finish a lesson and the flame keeps burning."
        />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <p className="text-3xl font-extrabold text-amber-600">🔥 {data.streak}</p>
          <p className="text-sm font-semibold text-slate-600">{`${data.activeDays} of the last 7 days active`}</p>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2">
          {data.streakDays.map((entry) => {
            const active = entry.read || entry.learned;
            const label = new Date(`${entry.day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
            return (
              <div
                key={entry.day}
                title={formatDate(entry.day)}
                className={cn(
                  'rounded-xl border px-1 py-2 text-center',
                  active ? 'border-amber-200 bg-amber-50' : 'border-line bg-white',
                )}
              >
                <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">{label}</p>
                <p className={cn('mt-1 text-lg leading-none', !active && 'opacity-25 grayscale')} aria-hidden="true">
                  {active ? (entry.read ? '📖' : '✅') : '·'}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">{`${data.topicsRead} topics read so far`}</p>
          <Link to="/student/topics">
            <Button size="sm" icon="book">
              {data.readToday ? 'Read another topic' : 'Read a topic today'}
            </Button>
          </Link>
        </div>
        {nextMilestone && nextBadge ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-amber-900">
                <span aria-hidden="true">{nextBadge.icon}</span> {nextBadge.title}
              </p>
              <p className="text-xs font-bold text-amber-800">{`${data.streak} / ${nextMilestone.days}`}</p>
            </div>
            <ProgressBar className="mt-2 bg-amber-100" value={(data.streak / nextMilestone.days) * 100} tone="amber" />
            <p className="mt-1.5 text-xs leading-relaxed text-amber-800">{nextBadge.description}</p>
          </div>
        ) : null}
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Badge collection" subtitle="Locked badges show exactly what still needs to happen." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.badges.map((badge) => (
            <div key={badge.key} className={cn('rounded-2xl border p-4', badge.earnedAt ? 'border-brand-200 bg-brand-50/50' : 'border-line bg-white')}>
              <div className="flex items-start justify-between gap-2">
                <span className={cn('text-2xl', !badge.earnedAt && 'opacity-30 grayscale')} aria-hidden="true">
                  {badge.icon}
                </span>
                <Chip tone={badge.earnedAt ? 'emerald' : 'slate'}>{badge.earnedAt ? 'Earned' : 'Locked'}</Chip>
              </div>
              <p className="mt-2 text-sm font-bold text-ink">{badge.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{badge.description}</p>
              {badge.earnedAt ? <p className="mt-2 text-[11px] font-semibold text-emerald-700">{formatDate(badge.earnedAt)}</p> : null}
            </div>
          ))}
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="XP log" subtitle="Every entry comes from a stored learning event with a duplicate guard." />
        <div className="mt-3 space-y-2">
          {data.xpLog.length ? (
            data.xpLog.map((entry, index) => (
              <div key={index} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
                <div>
                  <p className="text-sm font-medium text-ink">{entry.reason}</p>
                  <p className="text-xs text-muted">{formatDate(entry.created_at)}</p>
                </div>
                <span className="text-sm font-extrabold text-brand-700">+{entry.amount} XP</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted">No XP events yet. Complete a diagnostic to start.</p>
          )}
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="This week" subtitle="Five recorded learning actions each week keeps momentum without pressure." />
        <p className="mt-3 text-sm text-slate-600">
          {weekCount} of 5 learning actions recorded in the last seven days.
        </p>
        <ProgressBar className="mt-2" value={(Math.min(5, weekCount) / 5) * 100} tone="emerald" />
      </Card>
    </div>
  );
}
