import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { LessonBody } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, ErrorBox, Loading, SectionHeading, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { ContinueRail, type ContinueStep } from '../../components/ContinueRail';
import { formatDate, pct } from '../../lib/format';

interface LessonResponse {
  lesson: { id: string; concept_id: string; title: string; estimated_minutes: number; body: LessonBody };
  concept: { id: string; name?: string; summary?: string; classLevel?: number };
  prerequisites: { id: string; name: string }[];
  progress: { status: string; completed_at: string | null; reflection: string | null } | null;
  gap: { confidence: number; status: string } | null;
  chapterId?: string;
}

export default function LessonView() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi<LessonResponse>(`/student/lessons/${lessonId}`);
  const [reflection, setReflection] = useState('');
  const [busy, setBusy] = useState(false);
  const [completion, setCompletion] = useState<{ xpGain: number; newBadges: string[]; note: string; nextUp?: ContinueStep | null } | null>(null);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<Record<number, 'correct' | 'close'>>({});

  if (loading && !data) return <Loading label="Opening the lesson" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { lesson, concept, gap } = data;
  const body = lesson.body;
  const completed = data.progress?.status === 'completed';

  async function complete() {
    setBusy(true);
    try {
      const response = await post<{ xpGain: number; newBadges: string[]; note: string; nextUp?: ContinueStep | null }>(
        `/student/lessons/${lesson.id}/complete`,
        { reflection },
      );
      setCompletion(response);
      await reload();
    } catch (err: any) {
      setCompletion({ xpGain: 0, newBadges: [], note: err?.message ?? 'Could not save the completion.' });
    } finally {
      setBusy(false);
    }
  }

  function checkPractice(index: number) {
    const question = body.practice[index];
    const given = (practiceAnswers[index] ?? '').toLowerCase().trim();
    const expected = question.answer.toLowerCase().trim();
    if (!given) return;
    setFeedback((current) => ({ ...current, [index]: given === expected ? 'correct' : 'close' }));
    setRevealed((current) => ({ ...current, [index]: true }));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link to="/student/lessons" className="text-xs font-semibold text-brand-700 hover:underline">
          ← Foundation lessons
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Chip tone="brand">{concept.name}</Chip>
          <Chip>Class {concept.classLevel ?? 8}</Chip>
          <Chip><Icon name="clock" className="h-3 w-3" /> {lesson.estimated_minutes} min</Chip>
          {completed ? <Chip tone="emerald">Completed {formatDate(data.progress?.completed_at)}</Chip> : null}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{lesson.title}</h1>
        <p className="mt-1 text-sm text-muted">{concept.summary}</p>
      </div>

      {gap?.status === 'open' ? (
        <Alert tone="rose" title="This lesson rebuilds an open knowledge gap">
          Evidence confidence: {pct(gap.confidence * 100)}. Completing the lesson records your effort, but the gap stays open until a reassessment
          shows you can use the concept independently.
        </Alert>
      ) : null}

      <Card className="card-pad">
        <p className="text-[15px] leading-relaxed text-slate-700">{body.intro}</p>
        <div className="mt-4 flex gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <Mascot size={44} />
          <div>
            <p className="text-[11px] font-bold tracking-wide text-brand-700 uppercase">Big idea</p>
            <p className="mt-1 text-sm leading-relaxed font-medium text-brand-900">{body.bigIdea}</p>
          </div>
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Step by step" />
        <ol className="mt-4 space-y-3">
          {body.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{index + 1}</span>
              <div>
                <p className="text-sm font-bold text-ink">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Worked examples" subtitle="Read the reasoning, not just the answer." />
        <div className="mt-4 space-y-3">
          {body.examples.map((example) => (
            <div key={example.problem} className="rounded-xl border border-line p-4">
              <p className="text-sm font-bold text-ink">{example.problem}</p>
              <ol className="mt-2 space-y-1.5">
                {example.work.map((line, index) => (
                  <li key={index} className="flex gap-2 text-sm text-slate-600">
                    <span className="text-xs font-bold text-brand-500">{index + 1}.</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">Answer: {example.answer}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Common slips to avoid" />
        <ul className="mt-3 space-y-2">
          {body.pitfalls.map((pitfall) => (
            <li key={pitfall} className="flex items-start gap-2 text-sm text-slate-600">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              {pitfall}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Practise now" subtitle="Type an answer and check it, or reveal the worked answer." />
        <div className="mt-4 space-y-3">
          {body.practice.map((question, index) => (
            <div key={question.prompt} className="rounded-xl border border-line p-4">
              <p className="text-sm font-semibold text-ink">{question.prompt}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  className="input mt-0 max-w-xs"
                  value={practiceAnswers[index] ?? ''}
                  onChange={(event) => setPracticeAnswers((current) => ({ ...current, [index]: event.target.value }))}
                  placeholder="Your answer"
                  aria-label={`Answer for practice question ${index + 1}`}
                />
                <Button size="sm" variant="secondary" onClick={() => checkPractice(index)}>
                  Check
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRevealed((current) => ({ ...current, [index]: !current[index] }))}>
                  {revealed[index] ? 'Hide' : 'Show answer'}
                </Button>
              </div>
              {feedback[index] === 'correct' ? <p className="mt-2 text-xs font-semibold text-emerald-700">Correct — that matches the worked answer.</p> : null}
              {feedback[index] === 'close' ? <p className="mt-2 text-xs font-semibold text-amber-700">Not the exact answer. Compare with the worked answer below.</p> : null}
              {revealed[index] ? (
                <div className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">
                  <p className="font-semibold">Answer: {question.answer}</p>
                  <p className="mt-1 text-xs">{question.explanation}</p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      {completed && !completion ? (
        <Alert tone="emerald" title="Lesson already completed">
          You finished this lesson on {formatDate(data.progress?.completed_at)}. Reviewing it again is always fine; the gap closes only through a
          reassessment.
        </Alert>
      ) : null}

      {completion ? (
        <Card className="card-pad">
          <div className="flex items-start gap-3">
            <Mascot size={56} />
            <div>
              <p className="font-bold text-ink">{completion.xpGain > 0 ? `+${completion.xpGain} XP recorded` : 'Lesson saved'}</p>
              <p className="mt-1 text-sm text-slate-600">{completion.note}</p>
              {completion.newBadges.length ? <p className="mt-2 text-sm font-semibold text-brand-700">New badge: {completion.newBadges.join(', ')}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      const response = await post<{ assessmentId: string }>('/student/assessments', { kind: 'reassessment' });
                      navigate(`/student/diagnostic/${response.assessmentId}`);
                    } catch {
                      navigate('/student/assessments');
                    }
                  }}
                  icon="refresh"
                >
                  Take the reassessment
                </Button>
                <Link to={`/student/tutor?concept=${lesson.concept_id}`}>
                  <Button size="sm" variant="secondary" icon="sparkles">
                    Ask me a question
                  </Button>
                </Link>
              </div>
              {completion.nextUp ? (
                <div className="mt-4">
                  <ContinueRail step={completion.nextUp} doneTitle={lesson.title} seconds={10} />
                </div>
              ) : null}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="card-pad">
          <SectionHeading title="Finish this lesson" subtitle="Write one sentence about what you can now explain, then mark it complete." />
          <textarea
            className="input mt-3 min-h-[84px] resize-y"
            value={reflection}
            onChange={(event) => setReflection(event.target.value)}
            maxLength={400}
            placeholder="I can now explain…"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={complete} loading={busy} icon="check">
              Mark lesson complete
            </Button>
            <span className="text-xs text-muted">+20 XP · completion is recorded, mastery is not assumed</span>
          </div>
        </Card>
      )}

      {data.prerequisites.length ? (
        <p className="text-xs text-muted">
          Builds on: {data.prerequisites.map((p) => p.name).join(' → ')}. If any of these feel shaky, revisit it first — the gap map links to each
          one.
        </p>
      ) : null}
    </div>
  );
}
