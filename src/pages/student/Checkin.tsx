import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, ErrorBox, Loading, SectionHeading, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { LEARNING_CHALLENGES, CHALLENGE_BY_ID, type CheckinRecord } from '../../../shared/challenges';
import { formatDate } from '../../lib/format';

interface CheckinResponse {
  latest: CheckinRecord | null;
  history: CheckinRecord[];
}

export default function Checkin() {
  const { data, loading, error, reload } = useApi<CheckinResponse>('/student/checkin');
  const [selected, setSelected] = useState<string[]>([]);
  const [biggest, setBiggest] = useState('');
  const [note, setNote] = useState('');
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (data && !filled) {
      if (data.latest) {
        setSelected(data.latest.challenges);
        setBiggest(data.latest.biggest ?? '');
        setNote(data.latest.note ?? '');
      }
      setFilled(true);
    }
  }, [data, filled]);

  function toggle(challengeId: string) {
    setNotice(null);
    setSelected((current) => {
      if (current.includes(challengeId)) {
        if (biggest === challengeId) setBiggest('');
        return current.filter((item) => item !== challengeId);
      }
      return [...current, challengeId];
    });
  }

  async function save() {
    if (!selected.length) {
      setSaveError('Choose at least one thing that makes learning harder for you.');
      return;
    }
    setBusy(true);
    setSaveError(null);
    setNotice(null);
    try {
      await post('/student/checkin', { challenges: selected, biggest: biggest || undefined, note: note.trim() || undefined });
      setNotice('Saved. Your teacher now sees this as part of the class pattern.');
      await reload();
    } catch (err: any) {
      setSaveError(err?.message ?? 'Could not save your check-in.');
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <Loading label="Loading your check-ins" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const saved = data.latest;
  const selectedChallenges = LEARNING_CHALLENGES.filter((challenge) => selected.includes(challenge.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Learning check-in</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Tell us what actually makes maths harder for you. Your teacher sees class totals for each obstacle, never your name against an answer —
          so this is the place to be honest. Teaching plans are adjusted from these totals.
        </p>
      </div>

      {saved ? (
        <Card className="card-pad border-brand-200 bg-brand-50/50">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-brand-700 uppercase">Your last check-in</p>
              <p className="mt-1 text-sm text-slate-700">{formatDate(saved.createdAt)}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {saved.challenges.map((challengeId) => (
                  <Chip key={challengeId} tone={saved.biggest === challengeId ? 'rose' : 'brand'}>
                    {CHALLENGE_BY_ID[challengeId]?.title ?? challengeId}
                    {saved.biggest === challengeId ? ' · biggest' : ''}
                  </Chip>
                ))}
              </div>
              {saved.note ? <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-700">“{saved.note}”</p> : null}
            </div>
            <p className="text-xs text-muted">{data.history.length} check-in{data.history.length === 1 ? '' : 's'} recorded</p>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="card-pad">
          <SectionHeading
            title={saved ? 'Update your check-in' : 'What is getting in the way?'}
            subtitle="Select everything that applies. There are no wrong answers and nothing here changes your marks."
          />

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LEARNING_CHALLENGES.map((challenge) => {
              const active = selected.includes(challenge.id);
              return (
                <button
                  key={challenge.id}
                  type="button"
                  onClick={() => toggle(challenge.id)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                    active ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-200' : 'border-line bg-white hover:border-brand-300 hover:bg-brand-50/40',
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span aria-hidden className="text-lg leading-none">
                      {challenge.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">{challenge.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{challenge.looksLike}</p>
                    </div>
                    <span
                      className={cn(
                        'ml-auto mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                        active ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 text-transparent',
                      )}
                      aria-hidden
                    >
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4">
            <div>
              <label htmlFor="biggest" className="text-xs font-bold tracking-wide text-muted uppercase">
                Which one holds you back the most?
              </label>
              <select id="biggest" className="input mt-2" value={biggest} onChange={(event) => setBiggest(event.target.value)}>
                <option value="">Not sure / no single one</option>
                {selectedChallenges.map((challenge) => (
                  <option key={challenge.id} value={challenge.id}>
                    {challenge.title}
                  </option>
                ))}
              </select>
              {!selected.length ? <p className="mt-1 text-[11px] text-muted">Select at least one obstacle above to choose the biggest.</p> : null}
            </div>

            <div>
              <label htmlFor="note" className="text-xs font-bold tracking-wide text-muted uppercase">
                One sentence your teacher should know (optional)
              </label>
              <textarea
                id="note"
                className="input mt-2 min-h-[76px] resize-y"
                maxLength={300}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="For example: I lose the steps when we move to the next question too quickly."
              />
              <p className="mt-1 text-[11px] text-muted">{300 - note.length} characters left. Your note reaches the teacher as an anonymous theme, without your name attached.</p>
            </div>
          </div>

          {saveError ? (
            <div className="mt-4">
              <Alert tone="rose">{saveError}</Alert>
            </div>
          ) : null}
          {notice ? (
            <div className="mt-4">
              <Alert tone="emerald">{notice}</Alert>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={save} loading={busy} disabled={!selected.length} icon="check">
              {saved ? 'Save updated check-in' : 'Save my check-in'}
            </Button>
            <span className="text-xs text-muted">Takes a minute. Nothing is shared with other students.</span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="card-pad">
            <div className="flex items-start gap-3">
              <Mascot size={44} />
              <div>
                <p className="text-sm font-bold text-ink">How teaching can adapt</p>
                <p className="mt-1 text-xs text-muted">Each obstacle you pick maps to one concrete change your teacher can make.</p>
              </div>
            </div>
            <div className="mt-3 space-y-2.5">
              {selectedChallenges.length ? (
                selectedChallenges.map((challenge) => (
                  <div key={challenge.id} className="rounded-xl border border-line px-3 py-2.5">
                    <p className="text-xs font-bold text-ink">
                      {challenge.emoji} {challenge.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{challenge.teachingMove}</p>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-sm text-muted">
                  Pick an obstacle on the left and its teaching move appears here.
                </p>
              )}
            </div>
          </Card>

          {selectedChallenges.length ? (
            <Card className="card-pad">
              <p className="text-sm font-bold text-ink">What you can do this week</p>
              <ul className="mt-2 space-y-2">
                {selectedChallenges.map((challenge) => (
                  <li key={challenge.id} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                    <Icon name="arrow" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                    <span>
                      <span className="font-semibold text-ink">{challenge.title}:</span> {challenge.studentTip}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/student/tutor">
                  <Button size="sm" variant="secondary" icon="sparkles">
                    Ask me
                  </Button>
                </Link>
                <Link to="/student/map">
                  <Button size="sm" variant="ghost" icon="map">
                    Knowledge gap map
                  </Button>
                </Link>
                <Link to="/student/planner">
                  <Button size="sm" variant="ghost" icon="calendar">
                    Study planner
                  </Button>
                </Link>
              </div>
            </Card>
          ) : null}

          {data.history.length > 1 ? (
            <Card className="card-pad">
              <p className="text-sm font-bold text-ink">Earlier check-ins</p>
              <div className="mt-2 space-y-2">
                {data.history.slice(1).map((entry) => (
                  <div key={entry.id} className="rounded-xl border border-line px-3 py-2">
                    <p className="text-[11px] font-semibold text-muted">{formatDate(entry.createdAt)}</p>
                    <p className="mt-0.5 text-xs text-slate-700">{entry.challenges.map((challengeId) => CHALLENGE_BY_ID[challengeId]?.title ?? challengeId).join(' · ')}</p>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        A check-in is self-reported, so it is never treated as assessment evidence. Mastery on the gap map still changes only through validated
        answers. Teacher totals include every student in the class who has checked in, whether or not they have completed a diagnostic.
      </p>
    </div>
  );
}
