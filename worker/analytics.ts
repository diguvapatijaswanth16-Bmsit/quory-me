import type { ComparisonResult, GapView, KnowledgeMap, MapNode, MasteryStatus } from '../shared/types.ts';
import { CONCEPT_BY_ID } from './curriculum.ts';
import { all, one } from './db.ts';
import { computeMastery } from './mastery.ts';

// All progress numbers in the product are computed from assessment_items and
// learning_gaps rows. Nothing is generated for display.

interface EvidenceRow {
  concept_id: string;
  attempts: number;
  correct: number;
  distinct_questions: number;
}

export interface GapRow {
  id: string;
  concept_id: string;
  confidence: number;
  evidence_count: number;
  status: 'open' | 'resolved';
  updated_at: string;
}

export async function gapRows(db: D1Database, studentId: string): Promise<GapRow[]> {
  return all<GapRow>(db, 'SELECT id, concept_id, confidence, evidence_count, status, updated_at FROM learning_gaps WHERE student_id = ?', studentId);
}

function masteryFor(row: EvidenceRow | undefined): { status: MasteryStatus; masteryPercent: number | null; accuracy: number | null; confidence: number } {
  return computeMastery({
    attempts: row?.attempts ?? 0,
    correct: row?.correct ?? 0,
    distinctQuestions: row?.distinct_questions ?? 0,
  });
}

export async function conceptMap(db: D1Database, studentId: string, chapterId: string): Promise<KnowledgeMap> {
  const chapter = await one<{ id: string; name: string }>(db, 'SELECT id, name FROM chapters WHERE id = ?', chapterId);
  const concepts = await all<{ id: string; name: string; stage: MapNode['stage']; class_level: number; summary: string; chapter_id: string }>(
    db,
    'SELECT id, name, stage, class_level, summary, chapter_id FROM concepts WHERE chapter_id = ? ORDER BY position',
    chapterId,
  );
  // Current understanding is read from the most recent evidence: walk the
  // newest assessments until a concept has at least two answers, so a rebuilt
  // foundation is not held back forever by an old mistake.
  const rawEvidence = await all<{ concept_id: string; is_correct: number; question_id: string; assessment_id: string; created_at: string }>(
    db,
    `SELECT i.concept_id, i.is_correct, i.question_id, i.assessment_id, a.created_at
       FROM assessment_items i
       JOIN assessments a ON a.id = i.assessment_id
      WHERE a.student_id = ? AND a.status = 'completed'
      ORDER BY a.created_at DESC, i.seq DESC`,
    studentId,
  );
  const grouped = new Map<string, Map<string, { createdAt: string; attempts: number; correct: number; questions: Set<string> }>>();
  for (const row of rawEvidence) {
    const assessments = grouped.get(row.concept_id) ?? new Map();
    const entry = assessments.get(row.assessment_id) ?? { createdAt: row.created_at, attempts: 0, correct: 0, questions: new Set<string>() };
    entry.attempts += 1;
    entry.correct += row.is_correct;
    entry.questions.add(row.question_id);
    assessments.set(row.assessment_id, entry);
    grouped.set(row.concept_id, assessments);
  }
  const evidence: EvidenceRow[] = [...grouped.entries()].map(([conceptId, assessments]) => {
    const ordered = [...assessments.entries()].sort((a, b) => (a[1].createdAt < b[1].createdAt ? 1 : -1));
    let attempts = 0;
    let correct = 0;
    const questions = new Set<string>();
    for (const [, entry] of ordered) {
      attempts += entry.attempts;
      correct += entry.correct;
      entry.questions.forEach((question) => questions.add(question));
      if (attempts >= 2) break;
    }
    return { concept_id: conceptId, attempts, correct, distinct_questions: questions.size };
  });
  const prereqs = await all<{ concept_id: string; prereq_id: string }>(db, 'SELECT concept_id, prereq_id FROM concept_prerequisites');
  const gaps = await gapRows(db, studentId);
  const byConcept = new Map(evidence.map((e) => [e.concept_id, e]));
  const gapByConcept = new Map(gaps.map((g) => [g.concept_id, g]));

  const nodes: MapNode[] = concepts.map((concept) => {
    const row = byConcept.get(concept.id);
    const mastery = masteryFor(row);
    const gap = gapByConcept.get(concept.id);
    const openGap = gap && gap.status === 'open' ? gap : null;
    return {
      conceptId: concept.id,
      name: concept.name,
      stage: concept.stage,
      classLevel: concept.class_level,
      chapterId: concept.chapter_id,
      attempts: row?.attempts ?? 0,
      correct: row?.correct ?? 0,
      distinctQuestions: row?.distinct_questions ?? 0,
      accuracy: mastery.accuracy,
      masteryPercent: mastery.masteryPercent,
      status: openGap ? 'gap' : mastery.status,
      confidence: openGap ? openGap.confidence : mastery.confidence,
      summary: concept.summary,
      prerequisiteIds: prereqs.filter((p) => p.concept_id === concept.id).map((p) => p.prereq_id),
      gapId: openGap?.id ?? null,
      gapConfidence: openGap?.confidence ?? null,
      lessonId: `les_${concept.id}`,
    };
  });

  return {
    chapterId,
    chapterName: chapter?.name ?? chapterId,
    nodes,
    edges: prereqs.filter((p) => concepts.some((c) => c.id === p.concept_id) && concepts.some((c) => c.id === p.prereq_id)).map((p) => ({ from: p.prereq_id, to: p.concept_id })),
    summary: {
      strong: nodes.filter((n) => n.status === 'strong').length,
      practice: nodes.filter((n) => n.status === 'practice').length,
      gap: nodes.filter((n) => n.status === 'gap').length,
      unassessed: nodes.filter((n) => n.status === 'unassessed').length,
    },
  };
}

export async function studentGaps(db: D1Database, studentId: string): Promise<GapView[]> {
  const rows = await all<GapRow & { name: string; stage: string; concept_id: string }>(
    db,
    `SELECT g.id, g.concept_id, g.confidence, g.evidence_count, g.status, g.updated_at, c.name, c.stage
       FROM learning_gaps g JOIN concepts c ON c.id = g.concept_id
      WHERE g.student_id = ?
      ORDER BY g.status = 'open' DESC, g.confidence DESC`,
    studentId,
  );
  const prereqs = await all<{ concept_id: string; prereq_id: string }>(db, 'SELECT concept_id, prereq_id FROM concept_prerequisites');
  const lessons = await all<{ id: string; concept_id: string; title: string }>(db, 'SELECT id, concept_id, title FROM lessons');
  return rows.map((row) => {
    const chain: string[] = [];
    let current = row.concept_id;
    const seen = new Set<string>();
    while (prereqs.some((p) => p.concept_id === current) && chain.length < 4) {
      const next = prereqs.find((p) => p.concept_id === current)!;
      if (seen.has(next.prereq_id)) break;
      seen.add(next.prereq_id);
      chain.unshift(CONCEPT_BY_ID[next.prereq_id]?.name ?? next.prereq_id);
      current = next.prereq_id;
    }
    const lesson = lessons.find((l) => l.concept_id === row.concept_id);
    return {
      conceptId: row.concept_id,
      conceptName: row.name,
      stage: row.stage,
      confidence: row.confidence,
      evidenceCount: row.evidence_count,
      status: row.status,
      reason:
        row.status === 'open'
          ? `${row.evidence_count} assessment answer${row.evidence_count > 1 ? 's' : ''} point to this gap (confidence ${Math.round(row.confidence * 100)}%).`
          : 'A later assessment showed this concept was rebuilt.',
      lessonId: lesson?.id ?? null,
      lessonTitle: lesson?.title ?? null,
      prerequisiteChain: chain,
    };
  });
}

export async function comparisonFor(db: D1Database, studentId: string, chapterId: string): Promise<ComparisonResult> {
  const assessments = await all<{ id: string; kind: string; score: number; correct_count: number; question_count: number; created_at: string }>(
    db,
    "SELECT id, kind, score, correct_count, question_count, created_at FROM assessments WHERE student_id = ? AND chapter_id = ? AND status = 'completed' ORDER BY created_at",
    studentId,
    chapterId,
  );
  const initial = assessments.find((a) => a.kind === 'diagnostic') ?? null;
  const reassessments = assessments.filter((a) => a.kind === 'reassessment');
  const latest = reassessments[reassessments.length - 1] ?? null;

  if (!initial) {
    return {
      initial: null,
      latest: null,
      improvementPoints: null,
      mastered: [],
      needsPractice: [],
      note: 'Complete the initial diagnostic to start measuring improvement.',
    };
  }

  const initialItems = await all<{ concept_id: string; is_correct: number }>(db, 'SELECT concept_id, is_correct FROM assessment_items WHERE assessment_id = ?', initial.id);
  const latestItems = latest
    ? await all<{ concept_id: string; is_correct: number }>(db, 'SELECT concept_id, is_correct FROM assessment_items WHERE assessment_id = ?', latest.id)
    : [];

  const perConcept = (items: { concept_id: string; is_correct: number }[]) => {
    const map = new Map<string, { attempts: number; correct: number }>();
    for (const item of items) {
      const entry = map.get(item.concept_id) ?? { attempts: 0, correct: 0 };
      entry.attempts += 1;
      entry.correct += item.is_correct;
      map.set(item.concept_id, entry);
    }
    return map;
  };

  const before = perConcept(initialItems);
  const after = perConcept(latestItems);
  const mastered: ComparisonResult['mastered'] = [];
  const needsPractice: ComparisonResult['needsPractice'] = [];

  if (latest) {
    for (const [conceptId, entry] of after) {
      const beforeEntry = before.get(conceptId);
      const fromPct = beforeEntry && beforeEntry.attempts >= 2 ? Math.round((beforeEntry.correct / beforeEntry.attempts) * 100) : null;
      const toPct = entry.attempts >= 2 ? Math.round((entry.correct / entry.attempts) * 100) : null;
      const name = CONCEPT_BY_ID[conceptId]?.name ?? conceptId;
      if (entry.attempts >= 2 && entry.correct / entry.attempts >= 0.75) mastered.push({ conceptId, name, from: fromPct, to: toPct });
      else if (entry.attempts >= 2 && entry.correct / entry.attempts < 0.6) needsPractice.push({ conceptId, name, to: toPct });
    }
  }

  return {
    initial: { assessmentId: initial.id, score: initial.score, date: initial.created_at, correct: initial.correct_count, total: initial.question_count },
    latest: latest ? { assessmentId: latest.id, score: latest.score, date: latest.created_at, correct: latest.correct_count, total: latest.question_count } : null,
    improvementPoints: latest ? latest.score - initial.score : null,
    mastered,
    needsPractice,
    note: latest
      ? 'Scores count the core diagnostic questions. Confirmation probes add evidence but are not scored.'
      : 'Take a reassessment after finishing your recommended lessons to measure improvement.',
  };
}

export interface StudentSupportRow {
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
}

export async function classStudents(db: D1Database, classId: string): Promise<StudentSupportRow[]> {
  const students = await all<{ id: string; name: string; email: string; last_active: string | null }>(
    db,
    `SELECT u.id, u.name, u.email, sp.last_active
       FROM class_members m JOIN users u ON u.id = m.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE m.class_id = ? ORDER BY u.name`,
    classId,
  );

  const rows: StudentSupportRow[] = [];
  for (const student of students) {
    const assessments = await all<{ kind: string; score: number; created_at: string }>(
      db,
      "SELECT kind, score, created_at FROM assessments WHERE student_id = ? AND status = 'completed' ORDER BY created_at",
      student.id,
    );
    const initial = assessments.find((a) => a.kind === 'diagnostic');
    const latest = assessments[assessments.length - 1];
    const gaps = await all<{ concept_id: string; confidence: number }>(
      db,
      "SELECT concept_id, confidence FROM learning_gaps WHERE student_id = ? AND status = 'open' ORDER BY confidence DESC",
      student.id,
    );
    const lessons = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM learning_progress WHERE student_id = ? AND status = 'completed'", student.id);
    rows.push({
      id: student.id,
      name: student.name,
      email: student.email,
      latestScore: latest?.score ?? null,
      initialScore: initial?.score ?? null,
      openGaps: gaps.length,
      lessonsCompleted: lessons?.n ?? 0,
      lastActive: student.last_active,
      needsSupport: gaps.length >= 1 || (latest?.score ?? 100) < 50,
      topGap: gaps[0] ? CONCEPT_BY_ID[gaps[0].concept_id]?.name ?? gaps[0].concept_id : null,
    });
  }
  return rows;
}

export interface ClassAnalytics {
  class: { id: string; name: string; joinCode: string; classLevel: number };
  students: StudentSupportRow[];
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
}

export async function classAnalytics(db: D1Database, classId: string, chapterId: string): Promise<ClassAnalytics> {
  const cls = await one<{ id: string; name: string; join_code: string; class_level: number }>(db, 'SELECT id, name, join_code, class_level FROM classes WHERE id = ?', classId);
  if (!cls) throw new Error('class not found');
  const students = await classStudents(db, classId);
  const concepts = await all<{ id: string; name: string; stage: string; position: number }>(
    db,
    'SELECT id, name, stage, position FROM concepts WHERE chapter_id = ? ORDER BY position',
    chapterId,
  );

  const perConcept = [];
  for (const concept of concepts) {
    const stats = await one<{ attempts: number; correct: number; students: number }>(
      db,
      `SELECT COUNT(*) AS attempts, COALESCE(SUM(i.is_correct), 0) AS correct, COUNT(DISTINCT a.student_id) AS students
         FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id
         JOIN class_members m ON m.student_id = a.student_id AND m.class_id = ?
        WHERE i.concept_id = ? AND a.status = 'completed'`,
      classId,
      concept.id,
    );
    const gapStudents = await one<{ n: number }>(
      db,
      `SELECT COUNT(DISTINCT g.student_id) AS n FROM learning_gaps g
         JOIN class_members m ON m.student_id = g.student_id AND m.class_id = ?
        WHERE g.concept_id = ? AND g.status = 'open'`,
      classId,
      concept.id,
    );
    perConcept.push({
      conceptId: concept.id,
      name: concept.name,
      stage: concept.stage,
      assessedStudents: stats?.students ?? 0,
      strugglingStudents: gapStudents?.n ?? 0,
      strongStudents: 0,
      classAccuracy: stats && stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : null,
      lessonId: `les_${concept.id}`,
    });
  }

  // Count students who have demonstrated understanding per concept (>=2 correct, >=75%).
  const masteryRows = await all<{ concept_id: string; student_id: string; attempts: number; correct: number }>(
    db,
    `SELECT i.concept_id, a.student_id, COUNT(*) AS attempts, SUM(i.is_correct) AS correct
       FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id
       JOIN class_members m ON m.student_id = a.student_id AND m.class_id = ?
      WHERE a.status = 'completed'
      GROUP BY i.concept_id, a.student_id`,
    classId,
  );
  for (const concept of perConcept) {
    concept.strongStudents = masteryRows.filter(
      (r) => r.concept_id === concept.conceptId && r.correct >= 2 && r.correct / r.attempts >= 0.75,
    ).length;
  }

  const assessed = students.filter((s) => s.latestScore !== null).length;
  const recommendations: ClassAnalytics['recommendations'] = perConcept
    .filter((c) => c.assessedStudents >= 2 && c.strugglingStudents / Math.max(1, assessed) >= 0.4)
    .sort((a, b) => b.strugglingStudents - a.strugglingStudents)
    .slice(0, 3)
    .map((c) => ({
      title: `Whole-class revision: ${c.name}`,
      detail: `${c.strugglingStudents} of ${assessed} assessed students have an open gap in ${c.name}${
        c.classAccuracy !== null ? `, with a class accuracy of ${c.classAccuracy}%` : ''
      }. Assign the foundation lesson before moving ahead.`,
      conceptId: c.conceptId,
      kind: 'class-revision',
    }));

  const weakStudent = students.filter((s) => s.needsSupport);
  if (weakStudent.length) {
    recommendations.push({
      title: `${weakStudent.length} student${weakStudent.length > 1 ? 's need' : ' needs'} individual support`,
      detail: `${weakStudent
        .slice(0, 4)
        .map((s) => s.name.split(' ')[0])
        .join(', ')}${weakStudent.length > 4 ? ' and others' : ''} have open gaps. Start with the concept each student has the most evidence for.`,
      conceptId: null,
      kind: 'support',
    });
  }
  if (!recommendations.length) {
    recommendations.push({
      title: 'No class-wide gaps detected yet',
      detail: 'Once at least two students have completed a diagnostic, concept-level recommendations will appear here.',
      conceptId: null,
      kind: 'info',
    });
  }

  const trendRows = await all<{ date: string; score: number }>(
    db,
    `SELECT substr(a.created_at, 1, 10) AS date, a.score FROM assessments a
       JOIN class_members m ON m.student_id = a.student_id AND m.class_id = ?
      WHERE a.status = 'completed' ORDER BY a.created_at`,
    classId,
  );
  const byDate = new Map<string, { total: number; count: number }>();
  for (const row of trendRows) {
    const entry = byDate.get(row.date) ?? { total: 0, count: 0 };
    entry.total += row.score;
    entry.count += 1;
    byDate.set(row.date, entry);
  }
  const trend = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([date, entry]) => ({ label: date.slice(5), average: Math.round(entry.total / entry.count), count: entry.count }));

  return {
    class: { id: cls.id, name: cls.name, joinCode: cls.join_code, classLevel: cls.class_level },
    students,
    concepts: perConcept,
    recommendations,
    trend,
  };
}
