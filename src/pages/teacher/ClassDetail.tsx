import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { del, post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Field, Loading, Modal, SectionHeading, SectionHeading as Heading, Stat, cn } from '../../components/ui';
import { BarList, TrendLine } from '../../components/charts';
import { Icon } from '../../components/icons';
import { formatDate, pct, relativeDay } from '../../lib/format';

interface ClassAnalytics {
  class: { id: string; name: string; joinCode: string; classLevel: number };
  students: {
    id: string;
    name: string;
    email: string;
    latestScore: number | null;
    initialScore: number | null;
    openGaps: number;
    lessonsCompleted: number;
    lastActive: string | null;
    needsSupport: boolean;
    topGap: string | null;
  }[];
  concepts: {
    conceptId: string;
    name: string;
    stage: string;
    assessedStudents: number;
    strugglingStudents: number;
    strongStudents: number;
    classAccuracy: number | null;
    lessonId: string;
  }[];
  recommendations: { title: string; detail: string; conceptId: string | null; kind: string }[];
  trend: { label: string; average: number; count: number }[];
  chapterId: string;
  chapters: { id: string; name: string }[];
  assignments: { id: string; title: string; kind: string; concept_id: string | null; conceptName: string | null; instructions: string | null; due_date: string | null }[];
}

export default function ClassDetail() {
  const { classId } = useParams();
  const [chapterId, setChapterId] = useState('');
  const { data, loading, error, reload } = useApi<ClassAnalytics>(`/teacher/classes/${classId}${chapterId ? `?chapterId=${chapterId}` : ''}`);
  const [notice, setNotice] = useState<{ tone: 'emerald' | 'rose' | 'brand'; text: string } | null>(null);
  const [studentLookup, setStudentLookup] = useState('');
  const [adding, setAdding] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', kind: 'lesson', conceptId: '', instructions: '', dueDate: '' });
  const [busy, setBusy] = useState<string | null>(null);

  async function addStudent() {
    setAdding(true);
    setNotice(null);
    try {
      const response = await post<{ student: { name: string } }>(`/teacher/classes/${classId}/students`, { value: studentLookup });
      setStudentLookup('');
      setNotice({ tone: 'emerald', text: `${response.student.name} was added to the class.` });
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not add the student.' });
    } finally {
      setAdding(false);
    }
  }

  async function removeStudent(studentId: string, name: string) {
    if (!window.confirm(`Remove ${name} from this class? Their learning record stays intact.`)) return;
    setBusy(studentId);
    try {
      await del(`/teacher/classes/${classId}/students/${studentId}`);
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not remove the student.' });
    } finally {
      setBusy(null);
    }
  }

  async function createAssignment() {
    setBusy('assign');
    setNotice(null);
    try {
      await post('/teacher/assignments', {
        classId,
        title: assignForm.title,
        kind: assignForm.kind,
        conceptId: assignForm.conceptId || null,
        chapterId: data?.chapterId,
        instructions: assignForm.instructions,
        dueDate: assignForm.dueDate || null,
      });
      setAssignOpen(false);
      setAssignForm({ title: '', kind: 'lesson', conceptId: '', instructions: '', dueDate: '' });
      setNotice({ tone: 'emerald', text: 'Assignment created for this class.' });
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not create the assignment.' });
    } finally {
      setBusy(null);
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

  if (loading && !data) return <Loading label="Analysing class evidence" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const assessed = data.students.filter((student) => student.latestScore !== null);
  const average = assessed.length ? Math.round(assessed.reduce((sum, student) => sum + (student.latestScore ?? 0), 0) / assessed.length) : null;
  const support = data.students.filter((student) => student.needsSupport);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/teacher" className="text-xs font-semibold text-brand-700 hover:underline">
            ← All classes
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{data.class.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Chip tone="brand">Class {data.class.classLevel}</Chip>
            <span>Join code:</span>
            <span className="font-mono font-semibold text-ink">{data.class.joinCode}</span>
            <span>· {data.students.length} students</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input mt-0 w-auto py-2 text-sm" value={chapterId || data.chapterId} onChange={(event) => setChapterId(event.target.value)} aria-label="Chapter">
            {data.chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </select>
          <Button onClick={() => setAssignOpen(true)} icon="plus">
            Assign work
          </Button>
        </div>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Assessed students" value={`${assessed.length}/${data.students.length}`} hint="Completed at least one assessment" />
        <Stat label="Class average" value={average === null ? '—' : `${average}%`} tone="emerald" hint="Latest score per assessed student" />
        <Stat label="Need support" value={support.length} tone="rose" hint="Open gaps or below 50%" />
        <Stat label="Concept difficulties" value={data.concepts.filter((c) => c.assessedStudents > 0 && c.strugglingStudents > 0).length} tone="amber" hint="Concepts with open gaps" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="card-pad">
          <SectionHeading title="Concept-wise class performance" subtitle="Class accuracy uses every recorded answer across your class." />
          <div className="mt-4">
            <BarList
              items={data.concepts.map((concept) => ({
                label: concept.name,
                value: concept.classAccuracy,
                tone: concept.strugglingStudents > 0 ? 'rose' : concept.classAccuracy !== null && concept.classAccuracy >= 70 ? 'emerald' : 'amber',
                note: `${concept.assessedStudents} students assessed · ${concept.strugglingStudents} with an open gap · ${concept.strongStudents} demonstrating understanding`,
              }))}
            />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="card-pad">
            <SectionHeading title="AI teaching recommendations" subtitle="Generated from this class's assessment data and thresholds." />
            <div className="mt-3 space-y-2.5">
              {data.recommendations.map((recommendation, index) => (
                <div key={index} className="rounded-xl border border-brand-200 bg-brand-50/60 p-3.5">
                  <div className="flex items-start gap-2">
                    <Icon name="sparkles" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-sm font-bold text-ink">{recommendation.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{recommendation.detail}</p>
                      {recommendation.conceptId ? (
                        <Link to={`/teacher/classes/${data.class.id}`} className="mt-1.5 inline-block text-[11px] font-semibold text-brand-700 hover:underline">
                          Assign the foundation lesson →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeading title="Score trend" subtitle="Average score of completed assessments by date." />
            <div className="mt-2">
              {data.trend.length ? <TrendLine points={data.trend.map((point) => ({ label: point.label, value: point.average }))} height={150} /> : <p className="py-6 text-center text-sm text-muted">No completed assessments yet.</p>}
            </div>
          </Card>
        </div>
      </div>

      <Card className="card-pad">
        <SectionHeading title="Students" subtitle="Click a student to see the full evidence behind their progress." />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-bold tracking-wide text-muted uppercase">
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 pr-4">Latest score</th>
                <th className="py-2.5 pr-4">Change</th>
                <th className="py-2.5 pr-4">Support</th>
                <th className="py-2.5 pr-4">Lessons</th>
                <th className="py-2.5 pr-4">Activity</th>
                <th className="py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.students.map((student) => (
                <tr key={student.id} className="border-b border-line/60 last:border-0 hover:bg-brand-50/30">
                  <td className="py-3 pr-4">
                    <Link to={`/teacher/students/${student.id}`} className="font-semibold text-ink hover:text-brand-700">
                      {student.name}
                    </Link>
                    <p className="text-xs text-muted">{student.email}</p>
                  </td>
                  <td className="py-3 pr-4 font-bold text-ink">{student.latestScore === null ? '—' : `${student.latestScore}%`}</td>
                  <td className="py-3 pr-4">
                    {student.initialScore !== null && student.latestScore !== null ? (
                      <span className={cn('text-xs font-bold', student.latestScore >= student.initialScore ? 'text-emerald-600' : 'text-rose-600')}>
                        {student.latestScore - student.initialScore > 0 ? '+' : ''}
                        {student.latestScore - student.initialScore} pts
                      </span>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {student.needsSupport ? <Chip tone="rose">{student.topGap ?? 'Open gap'}</Chip> : <Chip tone="emerald">On track</Chip>}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{student.lessonsCompleted}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{relativeDay(student.lastActive)}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link to={`/teacher/students/${student.id}`} className="rounded-lg p-1.5 text-brand-700 hover:bg-brand-50" aria-label={`View ${student.name}`}>
                        <Icon name="chevron" className="h-4 w-4" />
                      </Link>
                      <button onClick={() => removeStudent(student.id, student.name)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove ${student.name}`} disabled={busy === student.id}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-line p-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (studentLookup.trim()) void addStudent();
          }}
        >
          <Field label="Add a student by email or personal link code">
            <input className="input mt-0 w-72" value={studentLookup} onChange={(event) => setStudentLookup(event.target.value)} placeholder="student@example.com or AARAV-4821" />
          </Field>
          <Button type="submit" loading={adding} disabled={!studentLookup.trim()} icon="plus">
            Add student
          </Button>
        </form>
      </Card>

      <Card className="card-pad">
        <SectionHeading title="Assignments for this class" />
        <div className="mt-4 space-y-2">
          {data.assignments.length ? (
            data.assignments.map((assignment) => (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink">{assignment.title}</p>
                  <p className="text-xs text-muted">
                    {assignment.kind === 'assessment' ? 'Assessment' : 'Lesson'}
                    {assignment.conceptName ? ` · ${assignment.conceptName}` : ''}
                    {assignment.due_date ? ` · due ${formatDate(assignment.due_date)}` : ''}
                  </p>
                  {assignment.instructions ? <p className="mt-1 text-xs text-slate-500">{assignment.instructions}</p> : null}
                </div>
                <button onClick={() => removeAssignment(assignment.id, assignment.title)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${assignment.title}`}>
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted">No assignments yet.</p>
          )}
        </div>
      </Card>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign work to this class">
        <div className="space-y-3.5">
          <Field label="Title">
            <input className="input" value={assignForm.title} onChange={(event) => setAssignForm((current) => ({ ...current, title: event.target.value }))} placeholder="Revise: negative signs in brackets" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select className="input" value={assignForm.kind} onChange={(event) => setAssignForm((current) => ({ ...current, kind: event.target.value }))}>
                <option value="lesson">Foundation lesson</option>
                <option value="assessment">Assessment check</option>
              </select>
            </Field>
            <Field label="Due date (optional)">
              <input className="input" type="date" value={assignForm.dueDate} onChange={(event) => setAssignForm((current) => ({ ...current, dueDate: event.target.value }))} />
            </Field>
          </div>
          <Field label="Concept">
            <select className="input" value={assignForm.conceptId} onChange={(event) => setAssignForm((current) => ({ ...current, conceptId: event.target.value }))}>
              <option value="">Whole chapter</option>
              {data.concepts.map((concept) => (
                <option key={concept.conceptId} value={concept.conceptId}>
                  {concept.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Instructions (optional)">
            <textarea className="input min-h-[80px]" value={assignForm.instructions} maxLength={500} onChange={(event) => setAssignForm((current) => ({ ...current, instructions: event.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createAssignment} loading={busy === 'assign'} disabled={assignForm.title.trim().length < 3}>
              Create assignment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
