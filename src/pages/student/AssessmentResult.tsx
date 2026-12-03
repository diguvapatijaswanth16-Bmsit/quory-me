import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { AssessmentResult, ComparisonResult } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, StatusPill, cn } from '../../components/ui';
import { Donut } from '../../components/charts';
import { Icon } from '../../components/icons';
import { formatDate, pct } from '../../lib/format';

export default function AssessmentResultPage() {
  const { assessmentId } = useParams();
  const navigate = useNavigate();
  const result = useApi<AssessmentResult>(`/student/assessments/${assessmentId}/result`);
  const progress = useApi<{ comparison: ComparisonResult }>('/student/progress');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');

  async function startReassessment() {
    if (!result.data) return;
    setStarting(true);
    setError(null);
    try {
      const chapterId = result.data.chapterName;
      const response = await post<{ assessmentId: string }>('/student/assessments', { kind: 'reassessment' });
      navigate(`/student/diagnostic/${response.assessmentId}`);
      void chapterId;
    } catch (err: any) {
      setError(err?.message ?? 'Could not start the reassessment.');
    } finally {
      setStarting(false);
    }
  }

  if (result.loading && !result.data) return <Loading label="Building your diagnostic report" />;
  if (result.error && !result.data) return <ErrorBox message={result.error} onRetry={result.reload} />;
  if (!result.data) return null;

  const data = result.data;
  const items = filter === 'wrong' ? data.items.filter((item) => !item.isCorrect) : data.items;
  const coreItems = data.items.filter((item) => !item.probedConceptId);
  const comparison = progress.data?.comparison;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/student/assessments" className="text-xs font-semibold text-brand-700 hover:underline">
            ← Assessments
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {data.kind === 'reassessment' ? 'Reassessment report' : 'Diagnostic report'}
          </h1>
          <p className="mt-1 text-sm text-muted">{data.chapterName} · {data.questionCount} core questions · {data.items.length} answers recorded</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/student/map">
            <Button variant="secondary" icon="map">
              Knowledge gap map
            </Button>
          </Link>
          <Button onClick={startReassessment} loading={starting} icon="refresh">
            Start reassessment
          </Button>
        </div>
      </div>

      {error ? <Alert tone="rose">{error}</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.4fr]">
        <Card className="card-pad">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <Donut
              size={148}
              segments={[
                { label: 'Correct', value: data.correctCount, color: '#10b981' },
                { label: 'Incorrect', value: Math.max(0, data.questionCount - data.correctCount), color: '#f43f5e' },
              ]}
              centerLabel={`${data.score}%`}
              centerSub="core score"
            />
            <div>
              <p className="text-sm font-bold text-ink">
                {data.correctCount} of {data.questionCount} core answers correct
              </p>
              <p className="mt-1 text-sm text-muted">
                {data.gaps.length
                  ? `${data.gaps.length} knowledge gap${data.gaps.length > 1 ? 's' : ''} identified from your answers.`
                  : 'No knowledge gap was confirmed in this attempt.'}
              </p>
              {data.probingNote ? <p className="mt-2 text-xs leading-relaxed text-slate-500">{data.probingNote}</p> : null}
            </div>
          </div>
          {comparison?.initial && comparison.latest ? (
            <div className="mt-5 rounded-xl border border-line bg-mist/70 p-3.5">
              <p className="text-[11px] font-bold tracking-wide text-muted uppercase">Your measured trend</p>
              <div className="mt-1 flex items-end gap-2">
                <span className="text-xl font-extrabold text-ink">{comparison.initial.score}%</span>
                <Icon name="arrow" className="mb-1 h-4 w-4 text-slate-400" />
                <span className={cn('text-xl font-extrabold', (comparison.improvementPoints ?? 0) > 0 ? 'text-emerald-600' : 'text-rose-600')}>{comparison.latest.score}%</span>
                <span className="mb-0.5 text-xs font-semibold text-muted">
                  ({comparison.improvementPoints! >= 0 ? '+' : ''}
                  {comparison.improvementPoints} points)
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted">Initial diagnostic → most recent reassessment</p>
            </div>
          ) : null}
        </Card>

        <Card className="card-pad">
          <SectionHeading title="What your answers revealed" subtitle="Each row shows the question, your answer, the correct answer and the concept involved." />
          <div className="mt-3 flex gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: 'all', label: `All answers (${data.items.length})` },
              { id: 'wrong', label: `Mistakes (${data.items.filter((item) => !item.isCorrect).length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'wrong')}
                className={cn('flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition', filter === tab.id ? 'bg-white text-ink shadow-sm' : 'text-slate-500')}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-2.5">
            {items.length ? (
              items.map((item) => (
                <div key={`${item.questionId}-${item.seq}`} className={cn('rounded-xl border p-3.5', item.isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/30')}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-ink">
                      {item.seq}. {item.prompt}
                    </p>
                    <span className={cn('chip shrink-0', item.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700')}>{item.isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </div>
                  <div className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                    <p className="text-slate-600">
                      Your answer: <span className="font-semibold text-ink">{item.answer || '—'}</span>
                    </p>
                    <p className="text-slate-600">
                      Correct answer: <span className="font-semibold text-ink">{item.correctAnswer}</span>
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.explanation}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Chip>{item.conceptName}</Chip>
                    {item.probedConceptName ? <Chip tone="amber">Confirmation · {item.probedConceptName}</Chip> : null}
                    {item.misconception ? <Chip tone="rose">{item.misconception}</Chip> : null}
                    {item.recommendation ? (
                      <Link to={`/student/lessons/${item.recommendation.lessonId}`} className="text-xs font-semibold text-brand-700 hover:underline">
                        Recommended: {item.recommendation.lessonTitle} →
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <Empty icon="check" title="No mistakes in this view" body="Every core answer here was correct. Try the reassessment to confirm the understanding holds." />
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <SectionHeading title="Diagnosed knowledge gaps" subtitle="A gap is recorded only when assessment evidence supports it." />
          <div className="mt-4 space-y-3">
            {data.gaps.length ? (
              data.gaps.map((gap) => (
                <div key={gap.conceptId} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{gap.conceptName}</p>
                    <Chip tone="rose">{pct(gap.confidence * 100)} confidence</Chip>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{gap.reason}</p>
                  {gap.prerequisiteChain.length ? (
                    <p className="mt-1 text-[11px] text-muted">Builds on: {gap.prerequisiteChain.join(' → ')}</p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {gap.lessonId ? (
                      <Link to={`/student/lessons/${gap.lessonId}`}>
                        <Button size="sm" icon="book">
                          Start foundation lesson
                        </Button>
                      </Link>
                    ) : null}
                    <Link to={`/student/tutor?concept=${gap.conceptId}`}>
                      <Button size="sm" variant="ghost" icon="sparkles">
                        Ask me
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <Empty icon="check" title="No gap confirmed" body="Your answers did not provide enough evidence of a missing foundation in this chapter." />
            )}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Concept-level results" subtitle="Percentages appear only after at least two answers on a concept." />
          <div className="mt-4 space-y-2.5">
            {data.conceptScores.map((concept) => (
              <div key={concept.conceptId} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{concept.name}</p>
                  <p className="text-xs text-muted">
                    {concept.correct}/{concept.attempts} answers correct
                    {concept.masteryPercent === null ? ' · limited evidence' : ` · ${concept.masteryPercent}%`}
                  </p>
                </div>
                <StatusPill status={concept.status} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            Concepts with a single correct answer stay “needs practice” until more evidence exists. A gap only closes after a later assessment
            shows the concept is usable, never because a lesson was clicked.
          </p>
        </Card>
      </div>

      <Card className="card-pad">
        <SectionHeading title="Core questions versus confirmation questions" />
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {coreItems.length} core questions determined your {data.score}% score. {data.items.length - coreItems.length} confirmation question
          {data.items.length - coreItems.length === 1 ? ' was' : 's were'} asked to verify a suspected foundation. Those answers are stored as
          evidence and change the gap map, but are not scored — so a diagnosis never distorts your percentage.
        </p>
      </Card>
    </div>
  );
}
