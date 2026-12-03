import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { formatDate } from '../../lib/format';

interface Curriculum {
  chapters: { id: string; name: string; classLevel: number; description: string; questionCount: number; conceptCount: number }[];
}

interface AssessmentRow {
  id: string;
  chapter_id: string;
  chapterName: string;
  kind: string;
  status: string;
  score: number | null;
  correct_count: number;
  question_count: number;
  created_at: string;
  completed_at: string | null;
}

export default function Assessments() {
  const navigate = useNavigate();
  const curriculum = useApi<Curriculum>('/curriculum');
  const list = useApi<{ assessments: AssessmentRow[] }>('/student/assessments');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const chapters = curriculum.data?.chapters ?? [];
  const [chapterId, setChapterId] = useState<string>('');
  const activeChapter = chapterId || chapters[0]?.id || '';

  async function start(kind: 'diagnostic' | 'reassessment', chapter: string) {
    setBusy(`${kind}-${chapter}`);
    setError(null);
    try {
      const response = await post<{ assessmentId: string }>('/student/assessments', { chapterId: chapter, kind });
      navigate(`/student/diagnostic/${response.assessmentId}`);
    } catch (err: any) {
      setError(err?.message ?? 'Could not start the assessment.');
    } finally {
      setBusy(null);
    }
  }

  if (curriculum.loading || list.loading) return <Loading label="Loading assessments" />;
  if (curriculum.error) return <ErrorBox message={curriculum.error} onRetry={curriculum.reload} />;

  const assessments = list.data?.assessments ?? [];
  const lastByChapter = new Map<string, AssessmentRow>();
  for (const row of assessments) {
    if (!lastByChapter.has(row.chapter_id)) lastByChapter.set(row.chapter_id, row);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Diagnostic & quizzes</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          A diagnostic is short and adaptive. Answer a question wrong and the engine may ask one confirmation question before it records a
          knowledge gap. Reassessments repeat the same concepts so improvement is comparable.
        </p>
      </div>

      {error ? <Alert tone="rose">{error}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {chapters.map((chapter) => {
          const last = lastByChapter.get(chapter.id);
          const inProgress = assessments.find((a) => a.chapter_id === chapter.id && a.status === 'in_progress');
          return (
            <Card key={chapter.id} className="card-pad">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Chip tone="brand">Class {chapter.classLevel} · Mathematics</Chip>
                  <h2 className="mt-2 text-lg font-bold text-ink">{chapter.name}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{chapter.description}</p>
                </div>
                {last ? <span className={cn('text-2xl font-extrabold', (last.score ?? 0) >= 70 ? 'text-emerald-600' : (last.score ?? 0) >= 40 ? 'text-amber-600' : 'text-rose-600')}>{last.score}%</span> : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                <Chip>{chapter.conceptCount} concepts</Chip>
                <Chip>{chapter.questionCount} validated questions</Chip>
                {last ? <Chip>Last: {last.kind} on {formatDate(last.completed_at)}</Chip> : <Chip>Not attempted</Chip>}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {inProgress ? (
                  <Button onClick={() => navigate(`/student/diagnostic/${inProgress.id}`)} icon="arrow">
                    Resume assessment
                  </Button>
                ) : (
                  <>
                    <Button onClick={() => start('diagnostic', chapter.id)} loading={busy === `diagnostic-${chapter.id}`} icon="target">
                      Start diagnostic
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => start('reassessment', chapter.id)}
                      loading={busy === `reassessment-${chapter.id}`}
                      icon="refresh"
                      disabled={!assessments.some((a) => a.chapter_id === chapter.id && a.kind === 'diagnostic' && a.status === 'completed')}
                    >
                      Start reassessment
                    </Button>
                  </>
                )}
              </div>
              {inProgress ? <p className="mt-2 text-xs text-muted">An unfinished {inProgress.kind} is waiting. Resuming keeps the answers already recorded.</p> : null}
            </Card>
          );
        })}
      </div>

      <Card className="card-pad">
        <SectionHeading title="Assessment history" subtitle="Every score is calculated from your responses to the core questions in that attempt." />
        <div className="mt-4">
          {list.loading ? (
            <Loading />
          ) : assessments.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-bold tracking-wide text-muted uppercase">
                    <th className="py-2.5 pr-4">Attempt</th>
                    <th className="py-2.5 pr-4">Chapter</th>
                    <th className="py-2.5 pr-4">Score</th>
                    <th className="py-2.5 pr-4">Core answers</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((row) => (
                    <tr key={row.id} className="border-b border-line/60 last:border-0">
                      <td className="py-3 pr-4">
                        <span className="font-semibold text-ink capitalize">{row.kind}</span>
                        {row.status === 'in_progress' ? <Chip tone="amber" className="ml-2">In progress</Chip> : null}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{row.chapterName}</td>
                      <td className="py-3 pr-4 font-bold text-ink">{row.status === 'completed' ? `${row.score}%` : '—'}</td>
                      <td className="py-3 pr-4 text-slate-600">{row.status === 'completed' ? `${row.correct_count}/${row.question_count}` : '—'}</td>
                      <td className="py-3 pr-4 text-slate-600">{formatDate(row.completed_at ?? row.created_at)}</td>
                      <td className="py-3 text-right">
                        <Link to={row.status === 'completed' ? `/student/result/${row.id}` : `/student/diagnostic/${row.id}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
                          {row.status === 'completed' ? 'View report' : 'Resume'}
                          <Icon name="chevron" className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon="clipboard" title="No assessments yet" body="Start a diagnostic above. It takes about six questions, and one confirmation question when an answer goes wrong." />
          )}
        </div>
      </Card>
    </div>
  );
}
