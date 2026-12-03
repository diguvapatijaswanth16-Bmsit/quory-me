import React from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ComparisonResult, GapView, KnowledgeMap, MapNode } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { Alert, Avatar, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, Stat, StatusPill, cn } from '../../components/ui';
import { KnowledgeMapGraph, MapLegend } from '../../components/KnowledgeMap';
import { Icon } from '../../components/icons';
import { formatDate, pct, relativeDay } from '../../lib/format';

interface StudentDetail {
  student: {
    id: string;
    name: string;
    email: string;
    class_level: number;
    board: string;
    target_chapter_id: string;
    chapterId: string;
    learning_pref: string;
    language: string;
    xp: number;
    streak: number;
    last_active: string | null;
  };
  map: KnowledgeMap;
  gaps: GapView[];
  comparison: ComparisonResult;
  lessons: { lesson_id: string; title: string; concept_id: string; conceptName: string; completed_at: string }[];
  assessments: { id: string; kind: string; score: number; correct_count: number; question_count: number; completed_at: string }[];
  recentMistakes: { prompt: string; concept_id: string; conceptName: string; misconception: string | null; created_at: string }[];
}

export default function TeacherStudent() {
  const { studentId } = useParams();
  const { data, loading, error, reload } = useApi<StudentDetail>(`/teacher/students/${studentId}`);

  if (loading && !data) return <Loading label="Loading student evidence" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { student, map, gaps, comparison, lessons, assessments, recentMistakes } = data;
  const openGaps = gaps.filter((gap) => gap.status === 'open');
  const needsSupport = openGaps.length > 0 || (comparison.latest?.score ?? 100) < 50;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/teacher" className="text-xs font-semibold text-brand-700 hover:underline">
          ← All classes
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Avatar name={student.name} className="h-12 w-12" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">{student.name}</h1>
            <p className="text-sm text-muted">
              Class {student.class_level} · {student.board} · {student.email}
            </p>
          </div>
          {needsSupport ? <Chip tone="rose">Needs support</Chip> : <Chip tone="emerald">On track</Chip>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Latest score" value={comparison.latest ? `${comparison.latest.score}%` : '—'} hint={comparison.initial ? `Initial: ${comparison.initial.score}%` : 'No diagnostic yet'} />
        <Stat label="Measured change" value={comparison.improvementPoints === null ? '—' : `${comparison.improvementPoints > 0 ? '+' : ''}${comparison.improvementPoints} pts`} tone={comparison.improvementPoints && comparison.improvementPoints > 0 ? 'emerald' : 'brand'} hint="Initial → latest reassessment" />
        <Stat label="Open gaps" value={openGaps.length} tone="rose" hint={`${gaps.length - openGaps.length} resolved`} />
        <Stat label="Learning activity" value={`${lessons.length} lessons`} hint={relativeDay(student.last_active)} tone="amber" />
      </div>

      {needsSupport ? (
        <Alert tone="rose" title="Suggested support for this student">
          {openGaps.length
            ? `Start with ${openGaps[0].conceptName} (${pct(openGaps[0].confidence * 100)} confidence). ${openGaps[0].prerequisiteChain.length ? `Build on ${openGaps[0].prerequisiteChain.join(' → ')} first.` : 'The foundation lesson is ready in their portal.'}`
            : 'The latest score is below 50% although no gap is confirmed yet. A new diagnostic would give clearer evidence.'}
        </Alert>
      ) : null}

      <Card className="card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading title="Knowledge gap map" subtitle={`${map.chapterName} · every colour comes from recorded answers`} />
          <MapLegend />
        </div>
        <div className="mt-3">
          <KnowledgeMapGraph data={map} />
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <SectionHeading title="Diagnosed gaps" />
          <div className="mt-3 space-y-2.5">
            {openGaps.length ? (
              openGaps.map((gap) => (
                <div key={gap.conceptId} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{gap.conceptName}</p>
                    <Chip tone="rose">{pct(gap.confidence * 100)}</Chip>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{gap.reason}</p>
                  <p className="mt-1 text-[11px] text-muted">{gap.evidenceCount} evidence point(s) · {gap.lessonTitle ? `lesson: ${gap.lessonTitle}` : 'no lesson linked'}</p>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3.5 py-5 text-sm text-muted">No open gap recorded for this student.</p>
            )}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Assessment history" subtitle="Scores are computed from core answers only." />
          <div className="mt-3 space-y-2">
            {assessments.length ? (
              assessments.map((assessment) => (
                <div key={assessment.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-ink capitalize">{assessment.kind}</p>
                    <p className="text-xs text-muted">{formatDate(assessment.completed_at)} · {assessment.correct_count}/{assessment.question_count} core</p>
                  </div>
                  <span className={cn('text-sm font-extrabold', assessment.score >= 70 ? 'text-emerald-600' : assessment.score >= 45 ? 'text-amber-600' : 'text-rose-600')}>{assessment.score}%</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No completed assessments.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="card-pad">
          <SectionHeading title="Recent mistakes" subtitle="Use these to target a short intervention." />
          <div className="mt-3 space-y-2">
            {recentMistakes.length ? (
              recentMistakes.map((mistake, index) => (
                <div key={index} className="rounded-xl border border-line px-3.5 py-2.5">
                  <p className="text-sm font-medium text-ink">{mistake.prompt}</p>
                  <p className="mt-0.5 text-xs text-muted">{mistake.conceptName} · {formatDate(mistake.created_at)}</p>
                  {mistake.misconception ? <p className="mt-1 text-xs font-medium text-rose-700">{mistake.misconception}</p> : null}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No incorrect answers recorded.</p>
            )}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Completed lessons" />
          <div className="mt-3 space-y-2">
            {lessons.length ? (
              lessons.map((lesson) => (
                <div key={lesson.lesson_id} className="flex items-center justify-between gap-3 rounded-xl bg-mist/70 px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-ink">{lesson.title}</p>
                    <p className="text-xs text-muted">{lesson.conceptName}</p>
                  </div>
                  <span className="text-xs text-muted">{formatDate(lesson.completed_at)}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No lessons completed yet.</p>
            )}
          </div>
          <div className="mt-4">
            <p className="text-[11px] leading-relaxed text-muted">
              Lesson completion is effort, not mastery. Concepts move to “demonstrated” only after at least two correct answers in an assessment.
            </p>
          </div>
        </Card>
      </div>

      <Card className="card-pad">
        <SectionHeading title="Concept evidence table" />
        <div className="mt-3 overflow-x-auto">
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
              {map.nodes.map((node: MapNode) => (
                <tr key={node.conceptId} className="border-b border-line/60 last:border-0">
                  <td className="py-2.5 pr-4 font-semibold text-ink">{node.name}</td>
                  <td className="py-2.5 pr-4 text-slate-600 capitalize">{node.stage}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{node.attempts ? `${node.correct}/${node.attempts}` : '—'}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{node.masteryPercent === null ? 'Limited' : `${node.masteryPercent}%`}</td>
                  <td className="py-2.5"><StatusPill status={node.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
