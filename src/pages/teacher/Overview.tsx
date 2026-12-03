import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { del, post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Field, Loading, Modal, SectionHeading, Stat, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { formatDate } from '../../lib/format';
import { CHALLENGE_BY_ID } from '../../../shared/challenges';

interface ClassSummary {
  id: string;
  name: string;
  join_code: string;
  class_level: number;
  studentCount: number;
  assessedCount: number;
  averageScore: number | null;
  needsSupport: number;
  openGaps: number;
}

interface Overview {
  classes: ClassSummary[];
  assignments: { id: string; class_id: string; title: string; kind: string; conceptName: string | null; due_date: string | null; created_at: string }[];
}

interface ClassCheckins {
  classId: string;
  className: string;
  classLevel: number;
  totalStudents: number;
  responded: number;
  counts: { challengeId: string; count: number; biggest: number }[];
  notes: string[];
}

export default function TeacherOverview() {
  const { data, loading, error, reload } = useApi<Overview>('/teacher/overview');
  const checkins = useApi<{ classes: ClassCheckins[] }>('/teacher/checkins');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', classLevel: '8' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);
  const [createdCode, setCreatedCode] = useState<{ name: string; code: string } | null>(null);

  async function createClass() {
    setBusy(true);
    setNotice(null);
    try {
      const response = await post<{ classId: string; joinCode: string }>('/teacher/classes', { name: form.name, classLevel: Number(form.classLevel) });
      setModalOpen(false);
      setCreatedCode({ name: form.name, code: response.joinCode });
      setForm({ name: '', classLevel: '8' });
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not create the class.' });
    } finally {
      setBusy(false);
    }
  }

  async function removeAssignment(id: string, title: string) {
    if (!window.confirm(`Delete the assignment “${title}”?`)) return;
    try {
      await del(`/teacher/assignments/${id}`);
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not delete the assignment.' });
    }
  }

  if (loading && !data) return <Loading label="Loading your classes" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const totalStudents = data.classes.reduce((sum, cls) => sum + cls.studentCount, 0);
  const totalSupport = data.classes.reduce((sum, cls) => sum + cls.needsSupport, 0);
  const assessed = data.classes.reduce((sum, cls) => sum + cls.assessedCount, 0);
  const averageScores = data.classes.map((cls) => cls.averageScore).filter((score): score is number => score !== null);
  const overall = averageScores.length ? Math.round(averageScores.reduce((a, b) => a + b, 0) / averageScores.length) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Teacher analytics</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Concept-level difficulty from your students' actual diagnostic evidence, with recommendations derived from the data.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} icon="plus">
          Create class
        </Button>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}
      {createdCode ? (
        <Alert tone="emerald" title={`“${createdCode.name}” created`}>
          Share the join code <span className="font-mono font-bold">{createdCode.code}</span> with students, or add them by email from the class page.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Classes" value={data.classes.length} hint={`${totalStudents} students enrolled`} />
        <Stat label="Assessed students" value={assessed} tone="emerald" hint="At least one completed assessment" />
        <Stat label="Class average" value={overall === null ? '—' : `${overall}%`} hint="Latest score per assessed student" />
        <Stat label="Needing support" value={totalSupport} tone="rose" hint="Open gaps or score below 50%" />
      </div>

      {data.classes.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {data.classes.map((cls) => (
            <Card key={cls.id} className="card-pad">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Chip tone="brand">Class {cls.class_level} · Mathematics</Chip>
                  <h2 className="mt-2 text-lg font-bold text-ink">{cls.name}</h2>
                  <p className="mt-1 text-xs text-muted">Join code: <span className="font-mono font-semibold text-ink">{cls.join_code}</span></p>
                </div>
                <span className={cn('text-2xl font-extrabold', cls.averageScore === null ? 'text-slate-300' : cls.averageScore >= 70 ? 'text-emerald-600' : cls.averageScore >= 45 ? 'text-amber-600' : 'text-rose-600')}>
                  {cls.averageScore === null ? '—' : `${cls.averageScore}%`}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-mist/80 py-2">
                  <p className="text-sm font-bold text-ink">{cls.studentCount}</p>
                  <p className="text-[10px] font-medium text-muted">students</p>
                </div>
                <div className="rounded-lg bg-mist/80 py-2">
                  <p className="text-sm font-bold text-ink">{cls.openGaps}</p>
                  <p className="text-[10px] font-medium text-muted">open gaps</p>
                </div>
                <div className="rounded-lg bg-mist/80 py-2">
                  <p className="text-sm font-bold text-rose-700">{cls.needsSupport}</p>
                  <p className="text-[10px] font-medium text-muted">need support</p>
                </div>
              </div>
              <Link to={`/teacher/classes/${cls.id}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                Open class analytics <Icon name="chevron" className="h-4 w-4" />
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <Empty
          icon="users"
          title="No classes yet"
          body="Create a class to invite students. Sign in with the demo teacher account to explore a class with real assessment history."
          action={<Button onClick={() => setModalOpen(true)} icon="plus">Create your first class</Button>}
        />
      )}

      <Card className="card-pad">
        <SectionHeading
          title="What students say blocks their learning"
          subtitle="Self-reported learning check-ins, counted per class. Students are never named, so the answer can be honest."
        />
        {checkins.data?.classes.some((cls) => cls.responded > 0) ? (
          <div className="mt-4 space-y-4">
            {checkins.data.classes
              .filter((cls) => cls.responded > 0)
              .map((cls) => {
                const top = cls.counts.find((entry) => entry.count > 0);
                return (
                  <div key={cls.classId} className="rounded-2xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">{cls.className}</p>
                      <Chip tone={cls.responded === cls.totalStudents ? 'emerald' : 'brand'}>
                        {cls.responded} of {cls.totalStudents} checked in
                      </Chip>
                    </div>
                    <div className="mt-3 space-y-2">
                      {cls.counts
                        .filter((entry) => entry.count > 0)
                        .map((entry) => {
                          const challenge = CHALLENGE_BY_ID[entry.challengeId];
                          if (!challenge) return null;
                          const width = Math.round((entry.count / Math.max(cls.responded, 1)) * 100);
                          return (
                            <div key={entry.challengeId}>
                              <div className="flex items-center justify-between gap-3 text-xs">
                                <span className="font-semibold text-slate-700">
                                  {challenge.emoji} {challenge.title}
                                  {entry.biggest ? <span className="ml-1 text-[10px] font-bold text-rose-600 uppercase">· top {entry.biggest}</span> : null}
                                </span>
                                <span className="font-bold text-ink">
                                  {entry.count}/{cls.responded}
                                </span>
                              </div>
                              <div className="mt-1 h-2 overflow-hidden rounded-full bg-mist">
                                <div className="h-full rounded-full bg-brand-500" style={{ width: `${width}%` }} />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                    {cls.notes.length ? (
                      <div className="mt-3 space-y-1.5">
                        <p className="text-[11px] font-bold tracking-wide text-muted uppercase">In their own words</p>
                        {cls.notes.map((note, index) => (
                          <p key={index} className="rounded-lg bg-mist/70 px-3 py-1.5 text-xs text-slate-700">
                            “{note}”
                          </p>
                        ))}
                      </div>
                    ) : null}
                    {top && CHALLENGE_BY_ID[top.challengeId] ? (
                      <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs leading-relaxed text-brand-900">
                        <span className="font-bold">Next teaching move:</span> {CHALLENGE_BY_ID[top.challengeId].teachingMove}
                      </p>
                    ) : null}
                  </div>
                );
              })}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted">
            No check-ins yet. Students answer the six-obstacle check-in from their portal; class totals appear here so the next lesson can be planned around
            them.
          </p>
        )}
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Assignments" subtitle="Assigned lessons and checks for your classes." />
        <div className="mt-4 space-y-2.5">
          {data.assignments.length ? (
            data.assignments.map((assignment) => {
              const cls = data.classes.find((item) => item.id === assignment.class_id);
              return (
                <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-ink">{assignment.title}</p>
                    <p className="text-xs text-muted">
                      {cls?.name ?? 'Class'} · {assignment.kind === 'assessment' ? 'Assessment' : 'Lesson'}
                      {assignment.conceptName ? ` · ${assignment.conceptName}` : ''}
                      {assignment.due_date ? ` · due ${formatDate(assignment.due_date)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Chip tone={assignment.kind === 'assessment' ? 'amber' : 'brand'}>{assignment.kind}</Chip>
                    <button onClick={() => removeAssignment(assignment.id, assignment.title)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${assignment.title}`}>
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted">No assignments yet. Open a class to assign a foundation lesson.</p>
          )}
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create a class">
        <div className="space-y-4">
          <Field label="Class name">
            <input className="input" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Class 8B · Mathematics" />
          </Field>
          <Field label="Class level">
            <select className="input" value={form.classLevel} onChange={(event) => setForm((current) => ({ ...current, classLevel: event.target.value }))}>
              {[6, 7, 8, 9, 10].map((level) => (
                <option key={level} value={level}>
                  Class {level}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createClass} loading={busy} disabled={form.name.trim().length < 3}>
              Create class
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
