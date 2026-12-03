import React, { useMemo, useState } from 'react';
import { useApi } from '../../lib/useApi';
import { del, post, put } from '../../lib/api';
import { Alert, Button, Card, Chip, ErrorBox, Field, Loading, Modal, SectionHeading, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { dayLabel, formatDate, minutesToLabel } from '../../lib/format';

interface Slot {
  id: string;
  day: string;
  start_min: number;
  end_min: number;
  label: string;
  kind: 'school' | 'revision' | 'free';
  concept_id: string | null;
  conceptName: string | null;
  source: string;
}

interface Suggestion {
  conceptId: string;
  conceptName: string;
  day: string;
  startMin: number;
  endMin: number;
  label: string;
  reason: string;
}

interface PlannerResponse {
  slots: Slot[];
  suggestions: Suggestion[];
  days: { id: string; label: string }[];
}

const KIND_TONE = {
  school: 'border-slate-200 bg-slate-50',
  revision: 'border-brand-200 bg-brand-50',
  free: 'border-emerald-200 bg-emerald-50',
};

function toMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toTimeInput(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export default function Planner() {
  const { data, loading, error, reload } = useApi<PlannerResponse>('/student/planner');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [form, setForm] = useState({ day: 'mon', start: '17:00', end: '17:40', label: 'Revision session', kind: 'revision', conceptId: '' });
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'emerald' | 'rose' | 'brand'; text: string } | null>(null);

  const days = data?.days ?? [];
  const byDay = useMemo(() => {
    const map: Record<string, Slot[]> = {};
    for (const slot of data?.slots ?? []) {
      (map[slot.day] ??= []).push(slot);
    }
    for (const key of Object.keys(map)) map[key].sort((a, b) => a.start_min - b.start_min);
    return map;
  }, [data]);

  function openAdd(day = 'mon', suggestion?: Suggestion) {
    setEditing(null);
    setForm({
      day: suggestion?.day ?? day,
      start: suggestion ? toTimeInput(suggestion.startMin) : '17:00',
      end: suggestion ? toTimeInput(suggestion.endMin) : '17:40',
      label: suggestion?.label ?? 'Revision session',
      kind: 'revision',
      conceptId: suggestion?.conceptId ?? '',
    });
    setModalOpen(true);
  }

  function openEdit(slot: Slot) {
    setEditing(slot);
    setForm({
      day: slot.day,
      start: toTimeInput(slot.start_min),
      end: toTimeInput(slot.end_min),
      label: slot.label,
      kind: slot.kind,
      conceptId: slot.concept_id ?? '',
    });
    setModalOpen(true);
  }

  async function save() {
    setBusy('save');
    setNotice(null);
    try {
      const payload = {
        day: form.day,
        startMin: toMinutes(form.start),
        endMin: toMinutes(form.end),
        label: form.label,
        kind: form.kind,
        conceptId: form.conceptId || null,
      };
      if (editing) await put(`/student/planner/slots/${editing.id}`, payload);
      else await post('/student/planner/slots', payload);
      setModalOpen(false);
      setNotice({ tone: 'emerald', text: editing ? 'Session updated.' : 'Session added to your timetable.' });
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not save the session.' });
    } finally {
      setBusy(null);
    }
  }

  async function remove(slot: Slot) {
    if (!window.confirm(`Delete “${slot.label}”?`)) return;
    setBusy(slot.id);
    try {
      await del(`/student/planner/slots/${slot.id}`);
      await reload();
      setNotice({ tone: 'emerald', text: 'Session removed.' });
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not remove the session.' });
    } finally {
      setBusy(null);
    }
  }

  async function scheduleSuggestion(suggestion: Suggestion) {
    setBusy(suggestion.conceptId);
    try {
      await post('/student/planner/slots', {
        day: suggestion.day,
        startMin: suggestion.startMin,
        endMin: suggestion.endMin,
        label: suggestion.label,
        kind: 'revision',
        conceptId: suggestion.conceptId,
      });
      await reload();
      setNotice({ tone: 'emerald', text: `Revision session scheduled on ${dayLabel(suggestion.day)} at ${minutesToLabel(suggestion.startMin)}.` });
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not schedule this session.' });
    } finally {
      setBusy(null);
    }
  }

  async function autoGenerate() {
    setBusy('auto');
    try {
      const response = await post<{ created: string[] }>('/student/planner/generate');
      await reload();
      setNotice({ tone: 'emerald', text: `Scheduled ${response.created.length} revision session${response.created.length === 1 ? '' : 's'}: ${response.created.join('; ')}` });
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not generate sessions.' });
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <Loading label="Loading your planner" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Study planner</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Your school timetable plus revision sessions generated from open gaps. Sessions never overlap; you can edit any of them.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={autoGenerate} loading={busy === 'auto'} icon="sparkles">
            Auto-schedule revisions
          </Button>
          <Button onClick={() => openAdd()} icon="plus">
            Add session
          </Button>
        </div>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <div className="overflow-x-auto">
        <div className="grid min-w-[900px] grid-cols-7 gap-2.5">
          {days.map((day) => (
            <Card key={day.id} className="flex min-h-[320px] flex-col p-2.5">
              <div className="flex items-center justify-between px-1 pb-2">
                <p className="text-sm font-bold text-ink">{day.label}</p>
                <button onClick={() => openAdd(day.id)} className="rounded-md p-1 text-slate-400 hover:bg-brand-50 hover:text-brand-600" aria-label={`Add session on ${day.label}`}>
                  <Icon name="plus" className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex-1 space-y-1.5">
                {(byDay[day.id] ?? []).map((slot) => (
                  <div key={slot.id} className={cn('group rounded-lg border px-2 py-1.5', KIND_TONE[slot.kind])}>
                    <p className="text-[10px] font-semibold text-muted">
                      {minutesToLabel(slot.start_min)} – {minutesToLabel(slot.end_min)}
                    </p>
                    <p className="text-[11px] leading-tight font-semibold text-ink">{slot.label}</p>
                    {slot.source === 'ai' ? <span className="mt-0.5 inline-block text-[9px] font-bold text-brand-600 uppercase">Auto</span> : null}
                    <div className="mt-1 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                      <button onClick={() => openEdit(slot)} className="rounded p-0.5 text-slate-500 hover:text-brand-700" aria-label={`Edit ${slot.label}`}>
                        <Icon name="clock" className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(slot)} className="rounded p-0.5 text-slate-500 hover:text-rose-600" aria-label={`Delete ${slot.label}`}>
                        <Icon name="trash" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {(byDay[day.id] ?? []).length === 0 ? <p className="px-1 text-[11px] text-slate-400">Free</p> : null}
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card className="card-pad">
          <SectionHeading title="Recommended revision sessions" subtitle="Built from open gaps, prioritising foundations and avoiding existing commitments." />
          <div className="mt-4 space-y-2.5">
            {data.suggestions.length ? (
              data.suggestions.map((suggestion) => (
                <div key={`${suggestion.conceptId}-${suggestion.day}`} className="rounded-xl border border-line p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{suggestion.label}</p>
                    <Chip tone="brand">
                      {dayLabel(suggestion.day)} · {minutesToLabel(suggestion.startMin)}–{minutesToLabel(suggestion.endMin)}
                    </Chip>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{suggestion.reason}</p>
                  <Button size="sm" variant="secondary" className="mt-2" onClick={() => scheduleSuggestion(suggestion)} loading={busy === suggestion.conceptId} icon="calendar">
                    Add to timetable
                  </Button>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted">
                No new revision sessions are suggested right now — either no gaps are open, or each open gap already has a scheduled session.
              </p>
            )}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeading title="How suggestions work" />
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
            {[
              'Open gaps are ranked by diagnostic confidence.',
              'Foundational concepts are prioritised before advanced ones.',
              'Free windows avoid school blocks and existing sessions.',
              'Weekday slots use 4–8 PM; weekends also offer mornings.',
              'You can move or delete any generated session.',
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-mist/80 p-3 text-xs leading-relaxed text-muted">
            A scheduled revision does not change your mastery. Only your recorded assessment answers do.
          </p>
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit session' : 'Add a session'}>
        <div className="space-y-3.5">
          <Field label="Day">
            <select className="input" value={form.day} onChange={(event) => setForm((current) => ({ ...current, day: event.target.value }))}>
              {days.map((day) => (
                <option key={day.id} value={day.id}>
                  {day.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start">
              <input className="input" type="time" value={form.start} onChange={(event) => setForm((current) => ({ ...current, start: event.target.value }))} />
            </Field>
            <Field label="End">
              <input className="input" type="time" value={form.end} onChange={(event) => setForm((current) => ({ ...current, end: event.target.value }))} />
            </Field>
          </div>
          <Field label="Label">
            <input className="input" value={form.label} maxLength={80} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select className="input" value={form.kind} onChange={(event) => setForm((current) => ({ ...current, kind: event.target.value }))}>
                <option value="revision">Revision</option>
                <option value="school">School</option>
                <option value="free">Other</option>
              </select>
            </Field>
            <Field label="Concept (optional)">
              <select className="input" value={form.conceptId} onChange={(event) => setForm((current) => ({ ...current, conceptId: event.target.value }))}>
                <option value="">None</option>
                {Array.from(new Map(data.suggestions.map((s) => [s.conceptId, s.conceptName])).entries()).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="text-xs text-muted">Sessions must be between 5:00 AM and 11:00 PM and cannot overlap another session.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} loading={busy === 'save'} icon="check">
              {editing ? 'Save changes' : 'Add session'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
