import React from 'react';
import { Link } from 'react-router-dom';
import type { ComparisonResult, GapView, MapNode } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, Stat, StatusPill, cn } from '../../components/ui';
import { Donut, TrendLine } from '../../components/charts';
import { Icon } from '../../components/icons';
import { formatDate, pct } from '../../lib/format';

interface ProgressResponse {
  chapterId: string;
  comparison: ComparisonResult;
  nodes: MapNode[];
  gaps: GapView[];
  resolvedGaps: GapView[];
  lessons: { lesson_id: string; title: string; concept_id: string; conceptName: string; completed_at: string }[];
  assessments: { id: string; kind: string; score: number; correct: number; total: number; date: string }[];
}

export default function ProgressPage() {
  const { data, loading, error, reload } = useApi<ProgressResponse>('/student/progress');

  if (loading && !data) return <Loading label="Measuring your progress" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { comparison, nodes, gaps, resolvedGaps, lessons, assessments } = data;
  const assessed = nodes.filter((node) => node.attempts > 0);
  const trend = assessments.map((item) => ({ label: new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), value: item.score }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Progress & improvement</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Improvement is measured by comparing a comparable reassessment with your initial diagnostic. Nothing on this page is estimated or
          generated for display.
        </p>
      </div>

      {!comparison.initial ? (
        <Empty
          icon="chart"
          title="Nothing to compare yet"
          body="Complete the initial diagnostic first. After your personalised lessons, a reassessment produces the score comparison."
          action={
            <Link to="/student/assessments">
              <Button icon="target">Start the diagnostic</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="card-pad flex items-center gap-4">
              <Donut size={116} thickness={13} segments={[{ label: 'Score', value: comparison.initial.score, color: '#7d5ffb' }, { label: 'Rest', value: 100 - comparison.initial.score, color: '#efeafd' }]} centerLabel={`${comparison.initial.score}%`} centerSub="initial" />
              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">Initial diagnostic</p>
                <p className="mt-1 text-sm font-semibold text-ink">{formatDate(comparison.initial.date)}</p>
                <p className="text-xs text-muted">{comparison.initial.correct}/{comparison.initial.total} core answers</p>
              </div>
            </Card>
            <Card className="card-pad flex items-center gap-4">
              <Donut
                size={116}
                thickness={13}
                segments={[{ label: 'Score', value: comparison.latest?.score ?? 0, color: '#10b981' }, { label: 'Rest', value: 100 - (comparison.latest?.score ?? 0), color: '#efeafd' }]}
                centerLabel={comparison.latest ? `${comparison.latest.score}%` : '—'}
                centerSub="latest"
              />
              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">Latest reassessment</p>
                <p className="mt-1 text-sm font-semibold text-ink">{comparison.latest ? formatDate(comparison.latest.date) : 'Not taken yet'}</p>
                <p className="text-xs text-muted">{comparison.latest ? `${comparison.latest.correct}/${comparison.latest.total} core answers` : 'Finish your lessons, then reassess'}</p>
              </div>
            </Card>
            <Card className="card-pad flex flex-col justify-center">
              <p className="text-xs font-bold tracking-wide text-muted uppercase">Measured change</p>
              <div className="mt-1 flex items-end gap-2">
                <span className={cn('text-4xl font-extrabold', (comparison.improvementPoints ?? 0) > 0 ? 'text-emerald-600' : (comparison.improvementPoints ?? 0) < 0 ? 'text-rose-600' : 'text-ink')}>
                  {comparison.improvementPoints === null ? '—' : `${comparison.improvementPoints > 0 ? '+' : ''}${comparison.improvementPoints}`}
                </span>
                <span className="mb-1.5 text-sm font-semibold text-muted">percentage points</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{comparison.note}</p>
            </Card>
          </div>

          <Card className="card-pad">
            <SectionHeading title="Assessment trend" subtitle="Every completed attempt in this chapter." />
            <div className="mt-4">
              <TrendLine points={trend} />
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="card-pad">
              <SectionHeading title="Topics you have rebuilt" subtitle="Demonstrated understanding with at least two correct answers." />
              <div className="mt-3 space-y-2">
                {comparison.mastered.length ? (
                  comparison.mastered.map((item) => (
                    <div key={item.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.name}</p>
                        <p className="text-xs text-emerald-700">
                          {item.from !== null ? `${item.from}% → ` : ''}
                          {item.to !== null ? `${item.to}%` : 'evidence recorded'}
                        </p>
                      </div>
                      <Icon name="check" className="h-4 w-4 text-emerald-600" />
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl border border-dashed border-line px-3.5 py-5 text-sm text-muted">
                    Reassessment results will list concepts you have mastered. A lesson completion alone does not qualify.
                  </p>
                )}
              </div>
            </Card>

            <Card className="card-pad">
              <SectionHeading title="Topics requiring more practice" />
              <div className="mt-3 space-y-2">
                {comparison.needsPractice.length ? (
                  comparison.needsPractice.map((item) => (
                    <div key={item.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.name}</p>
                        <p className="text-xs text-amber-700">{item.to === null ? 'Limited evidence' : `${item.to}% on the latest check`}</p>
                      </div>
                      <Link to="/student/lessons" className="text-xs font-semibold text-brand-700 hover:underline">
                        Practise →
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl border border-dashed border-line px-3.5 py-5 text-sm text-muted">
                    {comparison.latest ? 'No concept fell below the practice threshold on your latest reassessment.' : 'Take a reassessment to identify which topics still need practice.'}
                  </p>
                )}
              </div>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Concepts assessed" value={`${assessed.length}/${nodes.length}`} hint="Grey concepts have no evidence yet" />
            <Stat label="Open gaps" value={gaps.length} tone="rose" hint={`${resolvedGaps.length} resolved by reassessment`} />
            <Stat label="Lessons completed" value={lessons.length} tone="emerald" hint="Recorded learning effort" />
          </div>

          {gaps.length ? (
            <Alert tone="rose" title={`${gaps.length} foundation${gaps.length > 1 ? 's' : ''} still open`}>
              <div className="mt-2 flex flex-wrap gap-2">
                {gaps.map((gap) => (
                  <Link key={gap.conceptId} to={`/student/lessons/${gap.lessonId ?? ''}`} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700">
                    {gap.conceptName} · {pct(gap.confidence * 100)}
                  </Link>
                ))}
              </div>
            </Alert>
          ) : null}

          <Card className="card-pad">
            <SectionHeading title="Concept evidence" subtitle="Percentages are shown only after two or more answers." />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-bold tracking-wide text-muted uppercase">
                    <th className="py-2.5 pr-4">Concept</th>
                    <th className="py-2.5 pr-4">Stage</th>
                    <th className="py-2.5 pr-4">Answers</th>
                    <th className="py-2.5 pr-4">Mastery</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {nodes.map((node) => (
                    <tr key={node.conceptId} className="border-b border-line/60 last:border-0">
                      <td className="py-3 pr-4 font-semibold text-ink">{node.name}</td>
                      <td className="py-3 pr-4 text-slate-600 capitalize">{node.stage}</td>
                      <td className="py-3 pr-4 text-slate-600">{node.attempts ? `${node.correct}/${node.attempts}` : '—'}</td>
                      <td className="py-3 pr-4 font-semibold text-ink">{node.masteryPercent === null ? '—' : `${node.masteryPercent}%`}</td>
                      <td className="py-3">
                        <StatusPill status={node.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <Card className="card-pad">
        <SectionHeading title="Assessment history" />
        <div className="mt-3 space-y-2">
          {assessments.length ? (
            assessments.slice().reverse().map((item) => (
              <Link key={item.id} to={`/student/result/${item.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5 hover:border-brand-300 hover:bg-brand-50/40">
                <div>
                  <p className="text-sm font-semibold text-ink capitalize">{item.kind}</p>
                  <p className="text-xs text-muted">{formatDate(item.date)} · {item.correct}/{item.total} core</p>
                </div>
                <span className="text-sm font-extrabold text-ink">{item.score}%</span>
              </Link>
            ))
          ) : (
            <p className="text-sm text-muted">No completed assessment yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
