import React from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ComparisonResult, GapView, KnowledgeMap } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, Stat, StatusPill, cn } from '../../components/ui';
import { Donut } from '../../components/charts';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { dayLabel, formatDate, minutesToLabel, pct } from '../../lib/format';

interface ChildDetailResponse {
  child: { id: string; name: string; class_level: number; board: string; chapterId: string; xp: number; streak: number; level: number };
  map: KnowledgeMap;
  gaps: GapView[];
  comparison: ComparisonResult;
  lessons: { title: string; concept_id: string; conceptName: string; completed_at: string }[];
  assessments: { id: string; kind: string; score: number; question_count: number; completed_at: string }[];
  revisionActivities: { conceptId: string; conceptName: string; action: string; lessonId: string | null; confidence: number; why: string }[];
  revisionSlots: { day: string; start_min: number; end_min: number; label: string; conceptName: string | null }[];
  summary: string[];
  practiceConcepts: { conceptId: string; name: string; masteryPercent: number | null }[];
  strongConcepts: { conceptId: string; name: string; masteryPercent: number | null }[];
}

export default function ChildDetail() {
  const { studentId } = useParams();
  const { data, loading, error, reload } = useApi<ChildDetailResponse>(`/parent/children/${studentId}`);

  if (loading && !data) return <Loading label="Loading your child's progress" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { child, comparison, gaps, lessons, assessments, revisionActivities, revisionSlots, summary, strongConcepts, practiceConcepts, map } = data;
  const openGaps = gaps.filter((gap) => gap.status === 'open');

  return (
    <div className="space-y-6">
      <div>
        <Link to="/parent" className="text-xs font-semibold text-brand-700 hover:underline">
          ← All children
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{child.name}</h1>
            <p className="mt-1 text-sm text-muted">Class {child.class_level} · {child.board} · Learning level {child.level}</p>
          </div>
          <Mascot size={64} />
        </div>
      </div>

      <Card className="card-pad">
        <SectionHeading title="Progress summary" subtitle="Written from recorded assessments and lessons — no estimates." />
        <div className="mt-3 space-y-2">
          {summary.map((line, index) => (
            <p key={index} className="text-sm leading-relaxed text-slate-700">
              {line}
            </p>
          ))}
        </div>
        {!comparison.initial ? (
          <div className="mt-3">
            <Empty icon="clipboard" title="Diagnostic not completed yet" body="Once your child completes the short diagnostic in the student portal, this summary fills with real evidence." />
          </div>
        ) : null}
      </Card>

      {comparison.initial ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="card-pad flex items-center gap-4">
            <Donut size={104} thickness={12} segments={[{ label: 'Initial', value: comparison.initial.score, color: '#7d5ffb' }, { label: 'Rest', value: 100 - comparison.initial.score, color: '#efeafd' }]} centerLabel={`${comparison.initial.score}%`} centerSub="initial" />
            <div>
              <p className="text-xs font-bold tracking-wide text-muted uppercase">Initial diagnostic</p>
              <p className="mt-1 text-sm font-semibold text-ink">{formatDate(comparison.initial.date)}</p>
            </div>
          </Card>
          <Card className="card-pad flex items-center gap-4">
            <Donut size={104} thickness={12} segments={[{ label: 'Latest', value: comparison.latest?.score ?? 0, color: '#10b981' }, { label: 'Rest', value: 100 - (comparison.latest?.score ?? 0), color: '#efeafd' }]} centerLabel={comparison.latest ? `${comparison.latest.score}%` : '—'} centerSub="latest" />
            <div>
              <p className="text-xs font-bold tracking-wide text-muted uppercase">Latest reassessment</p>
              <p className="mt-1 text-sm font-semibold text-ink">{comparison.latest ? formatDate(comparison.latest.date) : 'Not yet'}</p>
            </div>
          </Card>
          <Card className="card-pad flex flex-col justify-center">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Measured change</p>
            <p className={cn('mt-1 text-3xl font-extrabold', (comparison.improvementPoints ?? 0) > 0 ? 'text-emerald-600' : 'text-ink')}>
              {comparison.improvementPoints === null ? '—' : `${comparison.improvementPoints > 0 ? '+' : ''}${comparison.improvementPoints}`}
            </p>
            <p className="text-xs text-muted">percentage points</p>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <SectionHeading title="Strong subjects and concepts" subtitle="Demonstrated with at least two correct answers." />
          <div className="mt-3 space-y-2">
            {strongConcepts.length ? (
              strongConcepts.map((concept) => (
                <div key={concept.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5">
                  <p className="text-sm font-semibold text-ink">{concept.name}</p>
                  <Chip tone="emerald">{concept.masteryPercent === null ? 'Evidence recorded' : `${concept.masteryPercent}%`}</Chip>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3.5 py-5 text-sm text-muted">Strong concepts will appear as enough correct answers are recorded.</p>
            )}
            {practiceConcepts.length ? (
              <>
                <p className="pt-2 text-[11px] font-bold tracking-wide text-muted uppercase">Currently practising</p>
                {practiceConcepts.map((concept) => (
                  <div key={concept.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5">
                    <p className="text-sm font-semibold text-ink">{concept.name}</p>
                    <Chip tone="amber">{concept.masteryPercent === null ? 'Building evidence' : `${concept.masteryPercent}%`}</Chip>
                  </div>
                ))}
              </>
            ) : null}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Foundations to rebuild" subtitle={`${openGaps.length} open gap${openGaps.length === 1 ? '' : 's'} with assessment evidence.`} />
          <div className="mt-3 space-y-2.5">
            {openGaps.length ? (
              openGaps.map((gap) => (
                <div key={gap.conceptId} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{gap.conceptName}</p>
                    <Chip tone="rose">{pct(gap.confidence * 100)} confidence</Chip>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{gap.reason}</p>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3.5 py-5 text-sm text-muted">No open knowledge gaps recorded. Keep practising to keep understanding strong.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <SectionHeading title="Recommended revision at home" subtitle="Short activities tied to the current foundation." />
          <div className="mt-3 space-y-2.5">
            {revisionActivities.length ? (
              revisionActivities.map((activity) => (
                <div key={activity.conceptId} className="rounded-xl border border-line p-3.5">
                  <p className="text-sm font-bold text-ink">{activity.conceptName}</p>
                  <p className="mt-1 text-sm text-slate-600">{activity.action}</p>
                  <p className="mt-1 text-xs text-muted">{activity.why}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No revision activity is needed right now.</p>
            )}
          </div>
          {revisionSlots.length ? (
            <div className="mt-4 rounded-xl bg-mist/70 p-3">
              <p className="text-[11px] font-bold tracking-wide text-brand-700 uppercase">Scheduled in the student planner</p>
              <ul className="mt-1 space-y-1 text-xs text-slate-600">
                {revisionSlots.map((slot, index) => (
                  <li key={index}>
                    {dayLabel(slot.day)} {minutesToLabel(slot.start_min)}–{minutesToLabel(slot.end_min)} · {slot.label}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Completed lessons" subtitle={`${lessons.length} foundation lesson${lessons.length === 1 ? '' : 's'} completed.`} />
          <div className="mt-3 space-y-2">
            {lessons.length ? (
              lessons.map((lesson, index) => (
                <div key={index} className="flex items-center justify-between gap-3 rounded-xl bg-mist/70 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-ink">{lesson.title}</p>
                    <p className="text-xs text-muted">{lesson.conceptName}</p>
                  </div>
                  <span className="text-xs text-muted">{formatDate(lesson.completed_at)}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No lessons completed yet.</p>
            )}
          </div>
        </Card>
      </div>

      <Card className="card-pad">
        <SectionHeading title="Assessment performance" />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-bold tracking-wide text-muted uppercase">
                <th className="py-2.5 pr-4">Attempt</th>
                <th className="py-2.5 pr-4">Score</th>
                <th className="py-2.5 pr-4">Questions</th>
                <th className="py-2.5">Date</th>
              </tr>
            </thead>
            <tbody>
              {assessments.map((assessment) => (
                <tr key={assessment.id} className="border-b border-line/60 last:border-0">
                  <td className="py-2.5 pr-4 font-semibold text-ink capitalize">{assessment.kind}</td>
                  <td className={cn('py-2.5 pr-4 font-bold', assessment.score >= 70 ? 'text-emerald-600' : assessment.score >= 45 ? 'text-amber-600' : 'text-rose-600')}>{assessment.score}%</td>
                  <td className="py-2.5 pr-4 text-slate-600">{assessment.question_count} core</td>
                  <td className="py-2.5 text-slate-600">{formatDate(assessment.completed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!assessments.length ? <p className="py-4 text-sm text-muted">No completed assessments yet.</p> : null}
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Concept overview" subtitle={`${map.chapterName} · colours reflect recorded evidence.`} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {map.nodes.map((node) => (
            <div key={node.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{node.name}</p>
                <p className="text-[11px] text-muted">{node.attempts ? `${node.correct}/${node.attempts} answers correct` : 'Not yet assessed'}</p>
              </div>
              <StatusPill status={node.status} showLabel={false} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-mist/70 p-3">
          <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
          <p className="text-[11px] leading-relaxed text-muted">
            This page is private to your account. No other parent, student or public visitor can open your child's record.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link to="/parent">
          <Button variant="secondary">Back to children</Button>
        </Link>
      </div>
    </div>
  );
}
