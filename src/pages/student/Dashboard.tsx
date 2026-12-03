import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { StudentDashboard } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, ProgressBar, SectionHeading, Stat, StatusPill, cn } from '../../components/ui';
import { Donut, Ring } from '../../components/charts';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { dayLabel, formatDate, minutesToLabel, pct } from '../../lib/format';

export default function StudentDashboard() {
  const { data, loading, error, reload } = useApi<StudentDashboard>('/student/dashboard');
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function startAssessment(kind: 'diagnostic' | 'reassessment') {
    if (!data) return;
    setBusy(kind);
    setNotice(null);
    try {
      const response = await post<{ assessmentId: string }>('/student/assessments', { chapterId: data.chapter.id, kind });
      navigate(`/student/diagnostic/${response.assessmentId}`);
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not start the assessment.');
    } finally {
      setBusy(null);
    }
  }

  async function resetDemo() {
    if (!window.confirm("Reset Aarav's demo records? This clears assessments, gaps, lessons, XP and tutor messages so judges can run the scenario from the start.")) return;
    setBusy('reset');
    try {
      await post('/student/demo/reset');
      await reload();
      setNotice('Demo records cleared. Start with the diagnostic to reproduce the full scenario.');
    } catch (err: any) {
      setNotice(err?.message ?? 'Could not reset the demo.');
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <Loading label="Loading your learning map" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { profile, chapter, summary, focus, recentAssessments, completedLessons, timetableToday, nextRevision, achievements, weeklyGoal } = data;
  const earned = achievements.filter((badge) => badge.earnedAt);
  const hasAssessment = recentAssessments.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="brand">{chapter.subject}</Chip>
            <Chip>Class {profile.classLevel} · {profile.board}</Chip>
            {profile.isDemo ? <Chip tone="amber">Fictional demo account</Chip> : null}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Hello, {profile.name.split(' ')[0]}.</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {hasAssessment
              ? `Your evidence so far covers ${summary.diagnosedConcepts} of ${summary.totalConcepts} concepts in “${chapter.name}”.`
              : `Start with a short diagnostic on “${chapter.name}”. We will find the foundation behind any wrong answer — not just mark it wrong.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => startAssessment(hasAssessment ? 'reassessment' : 'diagnostic')} loading={busy === 'diagnostic' || busy === 'reassessment'} icon="target">
            {hasAssessment ? 'Start reassessment' : 'Start diagnostic'}
          </Button>
          {hasAssessment ? (
            <Button variant="secondary" onClick={() => startAssessment('diagnostic')} loading={busy === 'diagnostic'} icon="clipboard">
              New diagnostic
            </Button>
          ) : null}
        </div>
      </div>

      {notice ? <Alert tone="brand">{notice}</Alert> : null}
      {profile.isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>
            <span className="font-bold">Demo data.</span> Aarav Sharma and all class records are fictional. Run the hackathon scenario, or reset his records to start clean.
          </p>
          <Button size="sm" variant="secondary" onClick={resetDemo} loading={busy === 'reset'} icon="refresh">
            Reset demo data
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Latest score" value={summary.latestScore === null ? '—' : `${summary.latestScore}%`} hint={summary.initialScore !== null ? `Initial diagnostic: ${summary.initialScore}%` : 'No diagnostic yet'} tone="brand" />
        <Stat label="Evidence-backed strengths" value={summary.strong} hint={`${summary.practice} needing practice`} tone="emerald" />
        <Stat label="Open knowledge gaps" value={summary.gap} hint="Each backed by assessment evidence" tone="rose" />
        <Stat label="Learning streak" value={`${profile.streak} day${profile.streak === 1 ? '' : 's'}`} hint={`Level ${profile.level} · ${profile.xp} XP`} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <Card className="card-pad">
            <SectionHeading
              title="Your next best step"
              subtitle="Ordered by the confidence of the diagnostic evidence, foundations first."
              action={
                <Link to="/student/map" className="text-sm font-semibold text-brand-700 hover:underline">
                  Open gap map →
                </Link>
              }
            />
            <div className="mt-4 space-y-3">
              {focus.length ? (
                focus.map((item, index) => (
                  <div key={item.conceptId} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{index + 1}</span>
                        <div>
                          <p className="text-sm font-bold text-ink">{item.name}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.reason}</p>
                        </div>
                      </div>
                      <Chip tone="rose">{pct(item.confidence * 100)} confidence</Chip>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {item.lessonId ? (
                        <Link to={`/student/lessons/${item.lessonId}`}>
                          <Button size="sm" variant="secondary" icon="book">
                            Rebuild this foundation
                          </Button>
                        </Link>
                      ) : null}
                      <Link to={`/student/tutor?concept=${item.conceptId}`}>
                        <Button size="sm" variant="ghost" icon="sparkles">
                          Ask me to explain
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <Empty
                  icon="target"
                  title={hasAssessment ? 'No open gaps recorded' : 'No diagnostic yet'}
                  body={
                    hasAssessment
                      ? 'Your recorded evidence does not show an open foundation gap in this chapter. A reassessment can confirm it is still strong.'
                      : 'Answer a short set of questions. If something goes wrong, the engine asks one more question before recording a gap.'
                  }
                  action={
                    <Button onClick={() => startAssessment(hasAssessment ? 'reassessment' : 'diagnostic')} icon="target">
                      {hasAssessment ? 'Start reassessment' : 'Start diagnostic'}
                    </Button>
                  }
                />
              )}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeading title="Recent assessments" subtitle="Scores count core questions only; confirmation probes add evidence without inflating the score." />
            <div className="mt-4 space-y-2.5">
              {recentAssessments.length ? (
                recentAssessments.map((item) => (
                  <Link
                    key={item.id}
                    to={`/student/result/${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink capitalize">{item.kind}</p>
                      <p className="text-xs text-muted">{formatDate(item.date)} · {item.total} core questions</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={cn('text-lg font-extrabold', item.score >= 70 ? 'text-emerald-600' : item.score >= 40 ? 'text-amber-600' : 'text-rose-600')}>{item.score}%</span>
                      <Icon name="chevron" className="h-4 w-4 text-slate-400" />
                    </div>
                  </Link>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No completed assessment yet.</p>
              )}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeading title="Completed foundation lessons" action={<Link to="/student/lessons" className="text-sm font-semibold text-brand-700 hover:underline">All lessons →</Link>} />
            <div className="mt-4 space-y-2">
              {completedLessons.length ? (
                completedLessons.slice(0, 4).map((lesson) => (
                  <Link key={lesson.lessonId} to={`/student/lessons/${lesson.lessonId}`} className="flex items-center justify-between gap-3 rounded-xl bg-mist/70 px-4 py-2.5 hover:bg-brand-50">
                    <div>
                      <p className="text-sm font-semibold text-ink">{lesson.title}</p>
                      <p className="text-xs text-muted">{lesson.conceptName} · {formatDate(lesson.completedAt)}</p>
                    </div>
                    <Icon name="check" className="h-4 w-4 text-emerald-500" />
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted">No lessons completed yet. Your recommended foundations appear above.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="card-pad">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">Learning level</p>
                <p className="mt-1 text-lg font-extrabold text-ink">Level {profile.level}</p>
              </div>
              <Ring value={profile.xpIntoLevel} max={profile.xpForNextLevel} size={84} thickness={8} label={`${profile.xp}`} sub="XP" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-amber-50 px-3 py-2.5">
                <p className="text-lg font-extrabold text-amber-700">🔥 {profile.streak}</p>
                <p className="text-[11px] font-medium text-amber-800">day streak</p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3 py-2.5">
                <p className="text-lg font-extrabold text-emerald-700">{weeklyGoal.done}/{weeklyGoal.target}</p>
                <p className="text-[11px] font-medium text-emerald-800">weekly goal</p>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>This week</span>
                <span>{Math.min(100, Math.round((weeklyGoal.done / weeklyGoal.target) * 100))}%</span>
              </div>
              <ProgressBar className="mt-1.5" value={(weeklyGoal.done / weeklyGoal.target) * 100} tone="emerald" />
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5">
              <Mascot size={34} />
              <p className="text-xs leading-relaxed text-brand-900">
                {earned.length ? `${earned.length} of ${achievements.length} badges earned.` : 'Complete your first diagnostic to earn the Gap Detective badge.'}
              </p>
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeading title="Today" subtitle="From your study timetable" action={<Link to="/student/planner" className="text-sm font-semibold text-brand-700 hover:underline">Edit →</Link>} />
            <div className="mt-4 space-y-2">
              {timetableToday.length ? (
                timetableToday.map((slot) => (
                  <div key={slot.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                    <span className={cn('h-8 w-1 rounded-full', slot.kind === 'school' ? 'bg-slate-300' : 'bg-brand-500')} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{slot.label}</p>
                      <p className="text-xs text-muted">{minutesToLabel(slot.startMin)} – {minutesToLabel(slot.endMin)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted">Nothing scheduled today. Add school blocks or revision sessions in the planner.</p>
              )}
            </div>
            {nextRevision ? (
              <div className="mt-4 rounded-xl bg-mist/80 p-3">
                <p className="text-[11px] font-bold tracking-wide text-brand-700 uppercase">Next revision focus</p>
                <p className="mt-1 text-sm font-semibold text-ink">{nextRevision.conceptName}</p>
                {nextRevision.slots.length ? (
                  <p className="text-xs text-muted">
                    {nextRevision.slots.map((slot) => `${dayLabel(slot.day)} ${minutesToLabel(slot.startMin)}`).join(' · ')}
                  </p>
                ) : (
                  <Link to="/student/planner" className="text-xs font-semibold text-brand-700 hover:underline">
                    Schedule a session →
                  </Link>
                )}
              </div>
            ) : null}
          </Card>

          <Card className="card-pad">
            <SectionHeading title="Concept mix" />
            <div className="mt-4 flex items-center gap-5">
              <Donut
                size={132}
                centerLabel={String(summary.diagnosedConcepts)}
                centerSub={`of ${summary.totalConcepts} assessed`}
                segments={[
                  { label: 'Strong', value: summary.strong, color: '#10b981' },
                  { label: 'Practice', value: summary.practice, color: '#f59e0b' },
                  { label: 'Gap', value: summary.gap, color: '#f43f5e' },
                  { label: 'Unassessed', value: summary.unassessed, color: '#e2e8f0' },
                ]}
              />
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {summary.strong} strong</p>
                <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> {summary.practice} practising</p>
                <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> {summary.gap} gaps</p>
                <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> {summary.unassessed} unassessed</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {focus.slice(0, 2).map((item) => (
                <StatusPill key={item.conceptId} status="gap" />
              ))}
              <Link to="/student/map" className="text-xs font-semibold text-brand-700 hover:underline">
                See the full map →
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
