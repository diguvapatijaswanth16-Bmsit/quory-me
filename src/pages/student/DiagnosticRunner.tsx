import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../../lib/api';
import { Alert, Button, Card, Chip, Loading, ProgressBar, Spinner, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { ContinueRail, type ContinueStep } from '../../components/ContinueRail';

interface Question {
  id: string;
  prompt: string;
  help: string | null;
  options: { id: string; label: string }[] | null;
  order: number;
  reason: 'core' | 'probe';
  probedConceptId: string | null;
  probedConceptName: string | null;
  difficulty: number;
}

interface Feedback {
  questionId: string;
  prompt: string;
  conceptName: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  misconception: string | null;
  implicatedConceptName: string | null;
  probeConfirmed: boolean | null;
  reason: string;
}

interface LoadResponse {
  assessmentId: string;
  status: 'in_progress' | 'completed';
  kind: string;
  question: Question | null;
  answered: number;
  maxQuestions: number;
}

interface AnswerResponse {
  feedback: Feedback;
  done: boolean;
  next?: Question;
  progress?: { answered: number; maxQuestions: number };
  xpGain?: number;
  newBadges?: string[];
  nextUp?: ContinueStep | null;
}

export default function DiagnosticRunner() {
  const { assessmentId } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [meta, setMeta] = useState<{ kind: string; answered: number; maxQuestions: number } | null>(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [finished, setFinished] = useState<{ assessmentId: string; nextUp: ContinueStep | null } | null>(null);

  const load = useCallback(async () => {
    if (!assessmentId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get<LoadResponse>(`/student/assessments/${assessmentId}`);
      if (data.status === 'completed') {
        navigate(`/student/result/${assessmentId}`, { replace: true });
        return;
      }
      setQuestion(data.question);
      setMeta({ kind: data.kind, answered: data.answered, maxQuestions: data.maxQuestions });
    } catch (err: any) {
      setError(err?.message ?? 'Could not load this assessment.');
    } finally {
      setLoading(false);
    }
  }, [assessmentId, navigate]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit() {
    if (!question || !answer.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const data = await post<AnswerResponse>(`/student/assessments/${assessmentId}/answers`, { questionId: question.id, answer });
      if (data.done) {
        setFinished({ assessmentId: assessmentId!, nextUp: data.nextUp ?? null });
        return;
      }
      setFeedback(data.feedback);
      if (data.next) {
        setQuestion(data.next);
        setAnswer('');
        setShowHelp(false);
        setMeta((current) => (current ? { ...current, answered: data.progress?.answered ?? current.answered + 1 } : current));
      }
    } catch (err: any) {
      setError(err?.message ?? 'Could not submit the answer.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Loading label="Preparing your diagnostic" />;
  if (error && !question) {
    return (
      <Card className="card-pad">
        <Alert tone="rose" title="Assessment unavailable">{error}</Alert>
        <Link to="/student/assessments" className="mt-4 inline-block">
          <Button variant="secondary">Back to assessments</Button>
        </Link>
      </Card>
    );
  }

  if (finished) {
    const reportLink = (
      <Link to={`/student/result/${finished.assessmentId}`} className="text-sm font-semibold text-brand-700 hover:underline">
        See the full report →
      </Link>
    );
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-ink">Assessment complete.</h1>
          <p className="mt-1 text-sm text-muted">Every answer is saved. The run keeps going — or open the report to see the evidence.</p>
        </div>
        {finished.nextUp ? (
          <ContinueRail
            step={finished.nextUp}
            doneTitle={meta?.kind === 'reassessment' ? 'Reassessment' : 'Diagnostic assessment'}
            extraAction={reportLink}
            seconds={10}
          />
        ) : (
          <Card className="card-pad">{reportLink}</Card>
        )}
      </div>
    );
  }

  if (!question) {
    return (
      <Card className="card-pad">
        <Alert tone="amber" title="No question waiting">
          This attempt has no questions left. Finish it from the assessments page, or start a new attempt.
        </Alert>
        <Link to="/student/assessments" className="mt-4 inline-block">
          <Button>Go to assessments</Button>
        </Link>
      </Card>
    );
  }

  const progressValue = meta ? (meta.answered / meta.maxQuestions) * 100 : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/student/assessments" className="text-xs font-semibold text-brand-700 hover:underline">
            ← Assessments
          </Link>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight text-ink capitalize">{meta?.kind === 'reassessment' ? 'Reassessment' : 'Diagnostic assessment'}</h1>
        </div>
        <div className="flex items-center gap-2">
          {question.reason === 'probe' ? <Chip tone="amber">Confirmation question</Chip> : <Chip tone="brand">Question {question.order}</Chip>}
          <Chip>{question.difficulty <= 1 ? 'Foundation' : question.difficulty === 2 ? 'Core' : 'Stretch'}</Chip>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-medium text-muted">
          <span>{meta?.answered ?? 0} answered</span>
          <span>Up to {meta?.maxQuestions ?? 12} questions including confirmations</span>
        </div>
        <ProgressBar className="mt-1.5" value={progressValue} />
      </div>

      {error ? <Alert tone="rose">{error}</Alert> : null}

      {question.reason === 'probe' ? (
        <Alert tone="amber" title="One quick confirmation">
          Your last answer suggested a possible gap in <strong>{question.probedConceptName}</strong>. This extra question checks whether it is a
          real foundation issue before the map changes.
        </Alert>
      ) : null}

      <Card className="card-pad">
        <p className="text-xs font-bold tracking-wide text-muted uppercase">{question.reason === 'probe' ? `Checking: ${question.probedConceptName}` : 'Solve this'}</p>
        <h2 className="mt-2 text-xl leading-snug font-bold text-ink sm:text-2xl">{question.prompt}</h2>

        {question.options ? (
          <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Answer options">
            {question.options.map((option) => (
              <button
                key={option.id}
                role="radio"
                aria-checked={answer === option.id}
                onClick={() => setAnswer(option.id)}
                disabled={!!feedback || submitting}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition',
                  answer === option.id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line hover:border-brand-300 hover:bg-brand-50/40',
                  feedback && 'opacity-90',
                )}
              >
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold', answer === option.id ? 'border-brand-500 bg-brand-600 text-white' : 'border-line text-slate-500')}>
                  {option.id.toUpperCase()}
                </span>
                <span className="text-sm font-medium text-ink">{option.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-5">
            <label htmlFor="answer" className="label">
              Your answer
            </label>
            <input
              id="answer"
              className="input text-lg"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !feedback) {
                  event.preventDefault();
                  void submit();
                }
              }}
              disabled={!!feedback || submitting}
              placeholder="Type your answer, e.g. 7 or 3/4"
              autoComplete="off"
            />
            <p className="mt-1.5 text-xs text-muted">Fractions can be typed as 3/4. Equations can be answered with just the value of x.</p>
          </div>
        )}

        {question.help ? (
          <div className="mt-4">
            <button onClick={() => setShowHelp((value) => !value)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline">
              <Icon name="info" className="h-4 w-4" />
              {showHelp ? 'Hide hint' : 'Show a hint'}
            </button>
            {showHelp ? <p className="mt-2 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-900">{question.help}</p> : null}
          </div>
        ) : null}

        {feedback ? (
          <div className="mt-5 space-y-3">
            <Alert tone={feedback.isCorrect ? 'emerald' : 'rose'} title={feedback.isCorrect ? 'Correct' : `Not quite — the answer is ${feedback.correctAnswer}`}>
              <p>{feedback.explanation}</p>
            </Alert>
            {!feedback.isCorrect ? (
              <div className="rounded-xl border border-line bg-mist/70 p-3.5 text-sm">
                <p className="text-xs font-bold tracking-wide text-muted uppercase">What this tells us</p>
                <p className="mt-1 text-ink">
                  Concept: <span className="font-semibold">{feedback.conceptName}</span>
                  {feedback.misconception ? (
                    <>
                      <br />
                      Likely slip: <span className="font-semibold">{feedback.misconception}</span>
                    </>
                  ) : null}
                  {feedback.implicatedConceptName ? (
                    <>
                      <br />
                      Foundation involved: <span className="font-semibold text-rose-700">{feedback.implicatedConceptName}</span>
                    </>
                  ) : null}
                </p>
                {feedback.probeConfirmed !== null ? (
                  <p className="mt-2 text-xs text-muted">
                    {feedback.probeConfirmed
                      ? 'The confirmation question also failed, so the evidence for this gap is stronger.'
                      : 'The confirmation question was correct, so no gap is recorded from this alone.'}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {!feedback ? (
            <Button onClick={submit} loading={submitting} disabled={!answer.trim()} icon="check">
              Submit answer
            </Button>
          ) : (
            <Button onClick={() => setFeedback(null)} icon="arrow">
              Next question
            </Button>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Mascot size={22} /> Validated on the server, not by an AI guess
          </span>
        </div>
      </Card>

      <Card className="p-4">
        <p className="text-xs leading-relaxed text-muted">
          <span className="font-bold text-ink">How scoring works.</span> Only core questions count towards the score. Confirmation questions add
          evidence for the gap map, so a wrong answer can never inflate or deflate your percentage artificially. Answers are checked with exact
          fraction comparison and algebraic equivalence.
        </p>
      </Card>
    </div>
  );
}
