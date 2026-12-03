import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { post } from '../lib/api';
import { Button, Card, Chip } from './ui';
import { Icon } from './icons';

// A finished activity always offers the next one, so a student can move through
// chapters the way they scroll a feed instead of stopping at a menu.
export interface ContinueStep {
  kind: 'topic' | 'diagnostic' | 'lesson';
  id: string;
  title: string;
  subtitle: string;
}

/** Open the next step, starting a fresh assessment when it is a diagnostic. */
export async function openContinueStep(step: ContinueStep, navigate: (path: string) => void) {
  if (step.kind === 'topic') {
    navigate(`/student/topics/${step.id}`);
    return;
  }
  if (step.kind === 'lesson') {
    navigate(`/student/lessons/${step.id}`);
    return;
  }
  const response = await post<{ assessmentId: string }>('/student/assessments', {
    chapterId: step.id,
    kind: 'reassessment',
  });
  navigate(`/student/diagnostic/${response.assessmentId}`);
}

interface ContinueRailProps {
  step: ContinueStep;
  /** What the student just finished, shown as the run's checkpoint. */
  doneTitle: string;
  /** Extra action, for example "See my report" before the run moves on. */
  extraAction?: React.ReactNode;
  seconds?: number;
  onStop?: () => void;
}

export function ContinueRail({ step, doneTitle, extraAction, seconds = 8, onStop }: ContinueRailProps) {
  const navigate = useNavigate();
  const [left, setLeft] = useState(seconds);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(false);
  const [stopped, setStopped] = useState(false);
  const attempted = useRef(false);

  useEffect(() => {
    if (stopped) return;
    if (left > 0) {
      const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
      return () => clearTimeout(timer);
    }
    // One automatic attempt only: a failure shows the error and waits for the
    // student to press “Start now” instead of retrying on a loop.
    if (attempted.current) return;
    attempted.current = true;
    setStarting(true);
    openContinueStep(step, navigate).catch(() => {
      setStarting(false);
      setError(true);
    });
  }, [left, stopped, step, navigate]);

  const stop = () => {
    setStopped(true);
    onStop?.();
  };

  const progress = stopped ? 0 : Math.max(0, (left / seconds) * 100);

  return (
    <Card className="overflow-hidden border-brand-200">
      <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-600 px-5 py-4 text-white">
        <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-brand-100 uppercase">
          <Icon name="check" className="h-4 w-4" /> {doneTitle}
        </p>
        <p className="mt-1 text-lg font-extrabold">Up next</p>
      </div>
      <div className="card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Chip tone="brand">{step.subtitle}</Chip>
            <p className="mt-2 text-base font-bold text-ink">{step.title}</p>
            <p className="mt-1 text-xs text-muted">It starts on its own in a moment.</p>
          </div>
          <div className="flex items-center gap-3">
            {!stopped ? (
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-brand-500 text-sm font-extrabold text-brand-700" aria-live="polite">
                {left}
              </span>
            ) : null}
            <Button
              size="sm"
              onClick={() => {
                setStarting(true);
                openContinueStep(step, navigate).catch(() => {
                  setStarting(false);
                  setError(true);
                });
              }}
              loading={starting}
              disabled={stopped}
              icon="arrow"
            >
              Start now
            </Button>
            <Button size="sm" variant="ghost" onClick={stop} disabled={stopped}>
              Stop
            </Button>
          </div>
        </div>
        {!stopped ? (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500 transition-all duration-1000" style={{ width: `${progress}%` }} />
          </div>
        ) : null}
        {extraAction ? <div className="mt-3">{extraAction}</div> : null}
        {error ? <p className="mt-2 text-xs font-semibold text-rose-600">Something went wrong</p> : null}
      </div>
    </Card>
  );
}
