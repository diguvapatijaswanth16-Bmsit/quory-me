import { Hono } from 'hono';
import type { AppEnv } from '../http.ts';
import { body, clientError, fail, num, requireUser, str } from '../http.ts';
import { all, id, nowIso, one, run } from '../db.ts';
import { CHAPTER_BY_ID, CHAPTERS, CONCEPT_BY_ID, CONCEPTS, QUESTIONS, QUESTIONS_BY_CONCEPT, type SeedQuestion } from '../curriculum.ts';
import { TOPICS_AP10, TOPIC_BY_CHAPTER } from '../topics-ap10.ts';
import { canonicalAnswer } from '../answer-check.ts';
import { analysePlan, nextQuestion, recordAnswer, startPlan, type DiagnosticPlan } from '../diagnostic.ts';
import { BADGES, levelFromXp } from '../gamification.ts';
import { addXp, awardAchievements, touchStreak } from '../rewards.ts';
import { conceptMap, comparisonFor, gapRows, studentGaps } from '../analytics.ts';
import { tutorReply } from '../ai.ts';
import { isLanguage } from '../languages.ts';
import { LEARNING_CHALLENGES, isChallengeId } from '../../shared/challenges.ts';

const student = new Hono<AppEnv>();

interface AssessmentRow {
  id: string;
  student_id: string;
  chapter_id: string;
  kind: 'diagnostic' | 'reassessment';
  status: 'in_progress' | 'completed';
  plan: string;
  score: number | null;
  correct_count: number;
  question_count: number;
  created_at: string;
  completed_at: string | null;
}

async function getProfile(c: any, userId: string) {
  return one<{ user_id: string; class_level: number; board: string; target_chapter_id: string; learning_pref: string; language: string; link_code: string; xp: number; streak: number; last_active: string | null }>(
    c.env.DB,
    'SELECT * FROM student_profiles WHERE user_id = ?',
    userId,
  );
}

function publicQuestion(question: SeedQuestion, order: number, reason: 'core' | 'probe', probedConceptId: string | null) {
  return {
    id: question.id,
    prompt: question.prompt,
    help: question.help ?? null,
    options: question.options ?? null,
    order,
    reason,
    probedConceptId,
    probedConceptName: probedConceptId ? CONCEPT_BY_ID[probedConceptId]?.name ?? null : null,
    difficulty: question.difficulty,
  };
}

/** Return the question that was served but not yet answered, if any. */
function outstandingQuestion(plan: DiagnosticPlan): SeedQuestion | null {
  const answered = new Set(plan.answers.map((a) => a.questionId));
  const pending = [...plan.served].reverse().find((qid) => !answered.has(qid));
  if (!pending) return null;
  return QUESTIONS.find((q) => q.id === pending) ?? null;
}

function probeConceptFor(plan: DiagnosticPlan, questionId: string): string | null {
  return plan.probes.find((p) => p.questionId === questionId)?.conceptId ?? null;
}

async function loadAssessment(c: any, assessmentId: string, userId: string): Promise<AssessmentRow | Response> {
  const assessment = await one<AssessmentRow>(c.env.DB, 'SELECT * FROM assessments WHERE id = ? AND student_id = ?', assessmentId, userId);
  if (!assessment) return fail(c, 404, 'Assessment not found.');
  return assessment;
}

async function buildResult(c: any, assessment: AssessmentRow) {
  const plan: DiagnosticPlan = JSON.parse(assessment.plan);
  const analysis = analysePlan(plan);
  const chapter = CHAPTER_BY_ID[assessment.chapter_id];
  const lessons = await all<{ id: string; concept_id: string; title: string }>(c.env.DB, 'SELECT id, concept_id, title FROM lessons');
  const lessonFor = (conceptId: string) => lessons.find((l) => l.concept_id === conceptId);

  const items = plan.answers.map((answer, index) => {
    const question = QUESTIONS.find((q) => q.id === answer.questionId)!;
    const statedConcept = CONCEPT_BY_ID[answer.conceptId]?.name ?? answer.conceptId;
    const gapConcept = answer.misconceptionConceptId ?? answer.conceptId;
    const lesson = lessonFor(gapConcept);
    const probed = answer.probedConceptId ? CONCEPT_BY_ID[answer.probedConceptId] : null;
    return {
      seq: index + 1,
      questionId: question.id,
      prompt: question.prompt,
      help: question.help ?? null,
      answer: answer.answer,
      correctAnswer: canonicalAnswer(question.answerSpec, question.options),
      isCorrect: answer.isCorrect,
      conceptId: answer.conceptId,
      conceptName: statedConcept,
      probedConceptId: answer.probedConceptId,
      probedConceptName: probed?.name ?? null,
      explanation: question.explanation,
      misconception: answer.misconception,
      misconceptionConceptId: answer.misconceptionConceptId,
      recommendation: lesson
        ? { conceptId: gapConcept, conceptName: CONCEPT_BY_ID[gapConcept]?.name ?? gapConcept, lessonId: lesson.id, lessonTitle: lesson.title }
        : null,
    };
  });

  const gaps = analysis.gaps.map((gap) => {
    const concept = CONCEPT_BY_ID[gap.conceptId];
    const lesson = lessonFor(gap.conceptId);
    return {
      conceptId: gap.conceptId,
      conceptName: concept?.name ?? gap.conceptId,
      stage: concept?.stage ?? 'current',
      confidence: gap.confidence,
      evidenceCount: gap.evidenceCount,
      status: 'open' as const,
      reason: gap.reasons[0] ?? 'Assessment evidence points to a gap in this concept.',
      lessonId: lesson?.id ?? null,
      lessonTitle: lesson?.title ?? null,
      prerequisiteChain: concept?.prerequisites.map((p) => CONCEPT_BY_ID[p]?.name ?? p) ?? [],
    };
  });

  return {
    assessmentId: assessment.id,
    kind: assessment.kind,
    chapterName: chapter?.name ?? assessment.chapter_id,
    score: assessment.score ?? analysis.score,
    correctCount: assessment.correct_count,
    questionCount: assessment.question_count,
    items,
    gaps,
    conceptScores: analysis.conceptTallies.map((tally) => ({
      conceptId: tally.conceptId,
      name: CONCEPT_BY_ID[tally.conceptId]?.name ?? tally.conceptId,
      correct: tally.correct,
      attempts: tally.attempts,
      masteryPercent: tally.mastery.masteryPercent,
      status: tally.mastery.status,
    })),
    probingNote: analysis.probeNote,
  };
}

async function finaliseAssessment(c: any, assessment: AssessmentRow, plan: DiagnosticPlan): Promise<Response> {
  const db = c.env.DB;
  const analysis = analysePlan(plan);
  const completedAt = nowIso();

  await run(db, "UPDATE assessments SET status = 'completed', plan = ?, score = ?, correct_count = ?, question_count = ?, completed_at = ? WHERE id = ?",
    JSON.stringify(plan), analysis.score, analysis.coreCorrect, analysis.coreAnswered, completedAt, assessment.id);

  await run(db, 'DELETE FROM assessment_items WHERE assessment_id = ?', assessment.id);
  for (const [index, answer] of plan.answers.entries()) {
    const question = QUESTIONS.find((q) => q.id === answer.questionId)!;
    await run(
      db,
      `INSERT INTO assessment_items (id, assessment_id, question_id, concept_id, probed_concept_id, seq, answer, is_correct, misconception, correct_answer, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id('ai'), assessment.id, answer.questionId, answer.conceptId, answer.probedConceptId, index + 1,
      answer.answer, answer.isCorrect ? 1 : 0, answer.misconception,
      canonicalAnswer(question.answerSpec, question.options), completedAt,
    );
  }

  // Persist gaps with their confidence, then resolve any concept the evidence
  // now supports strongly enough. A lesson completion alone never resolves a gap.
  for (const gap of analysis.gaps) {
    const existing = await one<{ id: string }>(db, 'SELECT id FROM learning_gaps WHERE student_id = ? AND concept_id = ?', assessment.student_id, gap.conceptId);
    await run(
      db,
      `INSERT INTO learning_gaps (id, student_id, concept_id, confidence, evidence_count, status, source_assessment_id, created_at, updated_at, resolved_at)
       VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, NULL)
       ON CONFLICT(student_id, concept_id) DO UPDATE SET
         confidence = excluded.confidence, evidence_count = excluded.evidence_count,
         status = 'open', source_assessment_id = excluded.source_assessment_id,
         updated_at = excluded.updated_at, resolved_at = NULL`,
      existing?.id ?? id('gap'), assessment.student_id, gap.conceptId, gap.confidence, gap.evidenceCount,
      assessment.id, completedAt, completedAt,
    );
    await run(
      db,
      `INSERT INTO recommendations (id, student_id, concept_id, action, reason, priority, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)
       ON CONFLICT(id) DO UPDATE SET reason = excluded.reason, priority = excluded.priority, status = 'open'`,
      `rec_${assessment.student_id}_${gap.conceptId}`, assessment.student_id, gap.conceptId,
      'Complete the foundation lesson', `Assessment evidence at ${Math.round(gap.confidence * 100)}% confidence points to this gap.`,
      1 + analysis.gaps.indexOf(gap), completedAt,
    );
  }

  for (const tally of analysis.conceptTallies) {
    if (tally.attempts >= 2 && tally.correct / tally.attempts >= 0.7) {
      await run(db, "UPDATE learning_gaps SET status = 'resolved', resolved_at = ?, updated_at = ? WHERE student_id = ? AND concept_id = ? AND status = 'open'",
        completedAt, completedAt, assessment.student_id, tally.conceptId);
    }
  }

  const xpGain = 30 + analysis.coreCorrect * 5;
  await addXp(db, assessment.student_id, xpGain, `${assessment.kind === 'diagnostic' ? 'Diagnostic' : 'Reassessment'} completed`, `assessment:${assessment.id}`);
  const streak = await touchStreak(db, assessment.student_id);
  const badges = await awardAchievements(db, assessment.student_id);
  const nextUp = await nextDiagnosticStep(db, assessment.student_id, assessment.chapter_id);

  return c.json({
    feedback: null,
    done: true,
    assessmentId: assessment.id,
    result: await buildResult(c, { ...assessment, status: 'completed', score: analysis.score, correct_count: analysis.coreCorrect, question_count: analysis.coreAnswered, plan: JSON.stringify(plan), completed_at: completedAt }),
    xpGain,
    streak,
    newBadges: badges,
    nextUp,
  });
}

student.post('/demo/reset', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const me = await one<{ is_demo: number }>(db, 'SELECT is_demo FROM users WHERE id = ?', user.id);
    if (!me || !me.is_demo) return fail(c, 403, 'Demo reset is only available for the seeded demo student.');
    await run(db, 'DELETE FROM assessment_items WHERE assessment_id IN (SELECT id FROM assessments WHERE student_id = ?)', user.id);
    await run(db, 'DELETE FROM assessments WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM learning_gaps WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM learning_progress WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM xp_events WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM achievements WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM tutor_messages WHERE student_id = ?', user.id);
    await run(db, 'DELETE FROM recommendations WHERE student_id = ?', user.id);
    await run(db, "DELETE FROM timetable_slots WHERE student_id = ? AND kind = 'revision'", user.id);
    await run(db, 'UPDATE student_profiles SET xp = 0, streak = 0, last_active = NULL WHERE user_id = ?', user.id);
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/dashboard', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const profile = await getProfile(c, user.id);
    if (!profile) return fail(c, 404, 'Student profile not found.');
    const chapterId = profile.target_chapter_id || CHAPTERS[0].id;
    const chapter = CHAPTER_BY_ID[chapterId];
    const subject = await one<{ name: string }>(db, 'SELECT s.name FROM subjects s JOIN chapters c ON c.subject_id = s.id WHERE c.id = ?', chapterId);
    const map = await conceptMap(db, user.id, chapterId);
    const gaps = (await studentGaps(db, user.id)).filter((g) => g.status === 'open');
    const assessments = await all<{ id: string; kind: string; score: number; correct_count: number; question_count: number; completed_at: string }>(
      db,
      "SELECT id, kind, score, correct_count, question_count, completed_at FROM assessments WHERE student_id = ? AND status = 'completed' ORDER BY completed_at DESC LIMIT 6",
      user.id,
    );
    const lessons = await all<{ lesson_id: string; concept_id: string; title: string; completed_at: string }>(
      db,
      `SELECT p.lesson_id, p.concept_id, l.title, p.completed_at FROM learning_progress p
         JOIN lessons l ON l.id = p.lesson_id
        WHERE p.student_id = ? AND p.status = 'completed' ORDER BY p.completed_at DESC`,
      user.id,
    );
    const todayIndex = (new Date().getUTCDay() + 6) % 7;
    const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const slots = await all<{ id: string; day: string; start_min: number; end_min: number; label: string; kind: string; concept_id: string | null }>(
      db,
      'SELECT id, day, start_min, end_min, label, kind, concept_id FROM timetable_slots WHERE student_id = ? ORDER BY start_min',
      user.id,
    );
    const earned = await all<{ badge_key: string; awarded_at: string }>(db, 'SELECT badge_key, awarded_at FROM achievements WHERE student_id = ?', user.id);
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const weeklyLessons = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM learning_progress WHERE student_id = ? AND status = 'completed' AND completed_at >= ?", user.id, weekAgo);
    const weeklyAssessments = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assessments WHERE student_id = ? AND status = 'completed' AND completed_at >= ?", user.id, weekAgo);

    const initial = assessments.find((a) => a.kind === 'diagnostic');
    const latest = assessments[0];
    const topGap = gaps[0];
    const revisionSlots = topGap
      ? slots.filter((s) => s.kind === 'revision' && s.concept_id === topGap.conceptId).map((s) => ({ day: s.day, startMin: s.start_min, endMin: s.end_min }))
      : [];

    const level = levelFromXp(profile.xp);

    return c.json({
      profile: {
        id: user.id, name: user.name, classLevel: profile.class_level, board: profile.board,
        school: null, linkCode: profile.link_code, learningPref: profile.learning_pref, language: profile.language,
        xp: profile.xp, level: level.level, xpIntoLevel: level.into, xpForNextLevel: level.next,
        streak: profile.streak, isDemo: !!user.is_demo,
      },
      chapter: { id: chapterId, name: chapter?.name ?? '', subject: subject?.name ?? 'Mathematics', description: chapter?.description ?? '' },
      summary: {
        strong: map.summary.strong, practice: map.summary.practice, gap: map.summary.gap, unassessed: map.summary.unassessed,
        diagnosedConcepts: map.nodes.filter((n) => n.attempts > 0).length, totalConcepts: map.nodes.length,
        latestScore: latest?.score ?? null, initialScore: initial?.score ?? null,
      },
      focus: gaps.slice(0, 3).map((gap) => ({
        conceptId: gap.conceptId, name: gap.conceptName, confidence: gap.confidence,
        reason: gap.reason, lessonId: gap.lessonId,
      })),
      recentAssessments: assessments.map((a) => ({ id: a.id, kind: a.kind, score: a.score, total: a.question_count, date: a.completed_at })),
      completedLessons: lessons.map((l) => ({ lessonId: l.lesson_id, title: l.title, conceptName: CONCEPT_BY_ID[l.concept_id]?.name ?? l.concept_id, completedAt: l.completed_at })),
      timetableToday: slots.filter((s) => s.day === days[todayIndex]).map((s) => ({ id: s.id, label: s.label, startMin: s.start_min, endMin: s.end_min, kind: s.kind })),
      nextRevision: topGap ? { conceptId: topGap.conceptId, conceptName: topGap.conceptName, slots: revisionSlots } : null,
      achievements: BADGES.map((badge) => ({ key: badge.key, title: badge.title, description: badge.description, earnedAt: earned.find((e) => e.badge_key === badge.key)?.awarded_at ?? null })),
      weeklyGoal: { target: 5, done: (weeklyLessons?.n ?? 0) + (weeklyAssessments?.n ?? 0) },
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/knowledge-map', async (c) => {
  try {
    const user = requireUser(c);
    const profile = await getProfile(c, user.id);
    const chapterId = str(c.req.query('chapterId'), 40) || profile?.target_chapter_id || CHAPTERS[0].id;
    if (!CHAPTER_BY_ID[chapterId]) return fail(c, 404, 'Chapter not found.');
    const map = await conceptMap(c.env.DB, user.id, chapterId);
    return c.json({ ...map, chapters: CHAPTERS.map((ch) => ({ id: ch.id, name: ch.name, classLevel: ch.classLevel })) });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/concepts/:conceptId', async (c) => {
  try {
    const user = requireUser(c);
    const conceptId = c.req.param('conceptId');
    const concept = CONCEPT_BY_ID[conceptId];
    if (!concept) return fail(c, 404, 'Concept not found.');
    const map = await conceptMap(c.env.DB, user.id, concept.chapterId);
    const node = map.nodes.find((n) => n.conceptId === conceptId);
    const history = await all<{ prompt: string; answer: string; correct_answer: string; is_correct: number; misconception: string | null; created_at: string; kind: string; probed_concept_id: string | null }>(
      c.env.DB,
      `SELECT q.prompt, i.answer, i.correct_answer, i.is_correct, i.misconception, i.created_at, a.kind, i.probed_concept_id
         FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id JOIN questions q ON q.id = i.question_id
        WHERE a.student_id = ? AND i.concept_id = ? AND a.status = 'completed'
        ORDER BY i.created_at DESC, i.seq DESC LIMIT 12`,
      user.id,
      conceptId,
    );
    const gap = await one<{ confidence: number; status: string; evidence_count: number }>(
      c.env.DB,
      'SELECT confidence, status, evidence_count FROM learning_gaps WHERE student_id = ? AND concept_id = ?',
      user.id,
      conceptId,
    );
    const practice = (QUESTIONS_BY_CONCEPT[conceptId] ?? []).slice(0, 3).map((q) => ({
      id: q.id, prompt: q.prompt, answer: canonicalAnswer(q.answerSpec, q.options), explanation: q.explanation,
    }));
    return c.json({
      concept: { id: concept.id, name: concept.name, summary: concept.summary, stage: concept.stage, classLevel: concept.classLevel, chapterId: concept.chapterId, chapterName: CHAPTER_BY_ID[concept.chapterId]?.name },
      node,
      prerequisites: concept.prerequisites.map((p) => ({ id: p, name: CONCEPT_BY_ID[p]?.name ?? p })),
      history: history.map((h) => ({ prompt: h.prompt, answer: h.answer, correctAnswer: h.correct_answer, isCorrect: !!h.is_correct, misconception: h.misconception, date: h.created_at, kind: h.kind, probed: !!h.probed_concept_id })),
      gap: gap ?? null,
      lesson: { id: `les_${conceptId}`, title: concept.lesson.title, minutes: concept.lesson.minutes },
      practice,
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/lessons', async (c) => {
  try {
    const user = requireUser(c);
    const profile = await getProfile(c, user.id);
    const chapterId = str(c.req.query('chapterId'), 40) || profile?.target_chapter_id || CHAPTERS[0].id;
    const rows = await all<{ id: string; concept_id: string; title: string; estimated_minutes: number; status: string | null; completed_at: string | null }>(
      c.env.DB,
      `SELECT l.id, l.concept_id, l.title, l.estimated_minutes, p.status, p.completed_at
         FROM lessons l JOIN concepts c ON c.id = l.concept_id
         LEFT JOIN learning_progress p ON p.lesson_id = l.id AND p.student_id = ?
        WHERE c.chapter_id = ? ORDER BY c.position`,
      user.id,
      chapterId,
    );
    const gaps = await gapRows(c.env.DB, user.id);
    return c.json({
      chapterId,
      chapters: CHAPTERS.map((ch) => ({ id: ch.id, name: ch.name, classLevel: ch.classLevel })),
      lessons: rows.map((r) => ({
        id: r.id, conceptId: r.concept_id, conceptName: CONCEPT_BY_ID[r.concept_id]?.name ?? r.concept_id,
        title: r.title, minutes: r.estimated_minutes, status: r.status ?? 'not_started', completedAt: r.completed_at,
        recommended: gaps.some((g) => g.concept_id === r.concept_id && g.status === 'open'),
      })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

// Reading a topic and completing graded work both count as a learning day, so
// the achievements page can show which of the last seven days had activity.
const DAY_MS = 86_400_000;

function dayKey(offsetDays = 0): string {
  return new Date(Date.now() - offsetDays * DAY_MS).toISOString().slice(0, 10);
}

interface StreakWeek {
  days: { day: string; read: boolean; learned: boolean }[];
  readToday: boolean;
  activeDays: number;
}

async function streakWeek(db: D1Database, studentId: string): Promise<StreakWeek> {
  const since = dayKey(6);
  const reads = await all<{ read_on: string }>(
    db,
    'SELECT DISTINCT read_on FROM topic_reads WHERE student_id = ? AND read_on >= ?',
    studentId,
    since,
  );
  const learning = await all<{ day: string }>(
    db,
    `SELECT DISTINCT substr(created_at, 1, 10) AS day FROM xp_events WHERE student_id = ? AND substr(created_at, 1, 10) >= ?
     UNION
     SELECT DISTINCT substr(completed_at, 1, 10) AS day FROM learning_progress WHERE student_id = ? AND completed_at IS NOT NULL AND substr(completed_at, 1, 10) >= ?`,
    studentId,
    since,
    studentId,
    since,
  );
  const readDays = new Set(reads.map((row) => row.read_on));
  const learningDays = new Set(learning.map((row) => row.day));
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = dayKey(6 - index);
    return { day, read: readDays.has(day), learned: learningDays.has(day) };
  });
  return {
    days,
    readToday: readDays.has(dayKey(0)),
    activeDays: days.filter((entry) => entry.read || entry.learned).length,
  };
}

// ---------------------------------------------------------------------------
// Continuous learning run ("reels")
//
// Every finished activity answers with the next one in the same feed, so a
// student can keep going without picking anything from a menu. Topics wrap
// around the fourteen chapters and diagnostics cycle through the chapters, so
// the run never dead-ends.
// ---------------------------------------------------------------------------
export interface ContinueStep {
  kind: 'topic' | 'diagnostic' | 'lesson';
  id: string;
  title: string;
  subtitle: string;
}

async function nextTopicStep(db: D1Database, studentId: string, afterTopicId?: string): Promise<ContinueStep> {
  const rows = await all<{ topic_id: string }>(db, 'SELECT DISTINCT topic_id FROM topic_reads WHERE student_id = ?', studentId);
  const read = new Set(rows.map((row) => row.topic_id));
  const order = TOPICS_AP10;
  const current = afterTopicId ? order.findIndex((topic) => topic.id === afterTopicId) : -1;
  for (let i = 1; i <= order.length; i++) {
    const topic = order[(current + i + order.length) % order.length];
    if (!read.has(topic.id)) {
      return { kind: 'topic', id: topic.id, title: topic.name, subtitle: 'Next chapter' };
    }
  }
  const fallback = order[(current + 1 + order.length) % order.length];
  return { kind: 'topic', id: fallback.id, title: fallback.name, subtitle: 'Next chapter' };
}

async function nextDiagnosticStep(db: D1Database, studentId: string, afterChapterId: string): Promise<ContinueStep> {
  const rows = await all<{ chapter_id: string }>(
    db,
    "SELECT DISTINCT chapter_id FROM assessments WHERE student_id = ? AND status = 'completed'",
    studentId,
  );
  const done = new Set(rows.map((row) => row.chapter_id));
  const current = CHAPTERS.findIndex((chapter) => chapter.id === afterChapterId);
  for (let i = 1; i <= CHAPTERS.length; i++) {
    const chapter = CHAPTERS[(current + i + CHAPTERS.length) % CHAPTERS.length];
    if (!done.has(chapter.id)) {
      return { kind: 'diagnostic', id: chapter.id, title: chapter.name, subtitle: 'Chapter diagnostic' };
    }
  }
  const fallback = CHAPTERS[(current + 1 + CHAPTERS.length) % CHAPTERS.length];
  return { kind: 'diagnostic', id: fallback.id, title: fallback.name, subtitle: 'Chapter diagnostic' };
}

async function nextLessonStep(db: D1Database, studentId: string, conceptId: string): Promise<ContinueStep | null> {
  const concept = CONCEPT_BY_ID[conceptId];
  if (!concept) return null;
  const rows = await all<{ id: string; title: string; concept_id: string; status: string | null }>(
    db,
    `SELECT l.id, l.title, l.concept_id, p.status
       FROM lessons l JOIN concepts c ON c.id = l.concept_id
       LEFT JOIN learning_progress p ON p.lesson_id = l.id AND p.student_id = ?
      WHERE c.chapter_id = ? ORDER BY c.position`,
    studentId,
    concept.chapterId,
  );
  const current = rows.findIndex((row) => row.concept_id === conceptId);
  for (let i = 1; i <= rows.length; i++) {
    const lesson = rows[(current + i + rows.length) % rows.length];
    if (lesson.status !== 'completed') {
      return { kind: 'lesson', id: lesson.id, title: lesson.title, subtitle: 'Next lesson' };
    }
  }
  return null;
}

student.get('/topics', async (c) => {
  try {
    const user = requireUser(c);
    const profile = await getProfile(c, user.id);
    const week = await streakWeek(c.env.DB, user.id);
    const readRows = await all<{ topic_id: string }>(
      c.env.DB,
      'SELECT DISTINCT topic_id FROM topic_reads WHERE student_id = ?',
      user.id,
    );
    const readTopics = new Set(readRows.map((row) => row.topic_id));
    return c.json({
      board: 'AP Board',
      classLevel: 10,
      progress: {
        streak: profile?.streak ?? 0,
        readToday: week.readToday,
        activeDays: week.activeDays,
        days: week.days,
        topicsRead: readTopics.size,
      },
      chapters: TOPICS_AP10.map((topic) => ({
        id: topic.id,
        number: topic.number,
        name: topic.name,
        description: topic.description,
        tagline: topic.tagline,
        names: topic.names,
        texts: topic.texts,
        conceptCount: topic.concepts.length,
        read: readTopics.has(topic.id),
      })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/topics/:chapterId', async (c) => {
  try {
    const user = requireUser(c);
    const topic = TOPIC_BY_CHAPTER[c.req.param('chapterId')];
    if (!topic) return fail(c, 404, 'Topic not found.');
    const index = TOPICS_AP10.findIndex((item) => item.id === topic.id);
    const previous = TOPICS_AP10[index - 1] ?? null;
    const next = TOPICS_AP10[index + 1] ?? null;
    const profile = await getProfile(c, user.id);
    const week = await streakWeek(c.env.DB, user.id);
    return c.json({
      topic,
      readToday: week.readToday,
      streak: profile?.streak ?? 0,
      previous: previous ? { id: previous.id, name: previous.name, number: previous.number, names: previous.names } : null,
      next: next ? { id: next.id, name: next.name, number: next.number, names: next.names } : null,
    });
  } catch (error) {
    return clientError(c, error);
  }
});

// Marking a chapter read is the reading half of the day streak: the first read
// of the day earns 10 XP and keeps the flame alive. Reading never changes mastery.
student.post('/topics/:chapterId/read', async (c) => {
  try {
    const user = requireUser(c);
    const topic = TOPIC_BY_CHAPTER[c.req.param('chapterId')];
    if (!topic) return fail(c, 404, 'Topic not found.');
    const today = dayKey(0);
    const inserted = await run(
      c.env.DB,
      'INSERT OR IGNORE INTO topic_reads (student_id, topic_id, read_on, created_at) VALUES (?, ?, ?, ?)',
      user.id,
      topic.id,
      today,
      nowIso(),
    );
    let xpGain = 0;
    if ((inserted.meta.changes ?? 0) > 0) {
      const granted = await addXp(c.env.DB, user.id, 10, 'Read a Learn topic', `topic-read:${today}`);
      if (granted) xpGain = 10;
    }
    const streak = await touchStreak(c.env.DB, user.id);
    const newBadges = await awardAchievements(c.env.DB, user.id);
    const week = await streakWeek(c.env.DB, user.id);
    const nextUp = await nextTopicStep(c.env.DB, user.id, topic.id);
    return c.json({ ok: true, xpGain, streak, newBadges, readToday: week.readToday, activeDays: week.activeDays, days: week.days, nextUp });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/lessons/:lessonId', async (c) => {
  try {
    const user = requireUser(c);
    const lesson = await one<{ id: string; concept_id: string; title: string; estimated_minutes: number; body: string }>(
      c.env.DB,
      'SELECT id, concept_id, title, estimated_minutes, body FROM lessons WHERE id = ?',
      c.req.param('lessonId'),
    );
    if (!lesson) return fail(c, 404, 'Lesson not found.');
    const concept = CONCEPT_BY_ID[lesson.concept_id];
    const progress = await one<{ status: string; completed_at: string | null; reflection: string | null }>(
      c.env.DB,
      'SELECT status, completed_at, reflection FROM learning_progress WHERE student_id = ? AND lesson_id = ?',
      user.id,
      lesson.id,
    );
    const gap = await one<{ confidence: number; status: string }>(
      c.env.DB,
      'SELECT confidence, status FROM learning_gaps WHERE student_id = ? AND concept_id = ?',
      user.id,
      lesson.concept_id,
    );
    return c.json({
      lesson: { ...lesson, body: JSON.parse(lesson.body) },
      concept: { id: lesson.concept_id, name: concept?.name, summary: concept?.summary, classLevel: concept?.classLevel },
      prerequisites: concept?.prerequisites.map((p) => ({ id: p, name: CONCEPT_BY_ID[p]?.name ?? p })) ?? [],
      progress: progress ?? null,
      gap: gap ?? null,
      chapterId: concept?.chapterId,
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/lessons/:lessonId/complete', async (c) => {
  try {
    const user = requireUser(c);
    const payload = (await body<Record<string, unknown>>(c)) ?? {};
    const lesson = await one<{ id: string; concept_id: string; title: string }>(c.env.DB, 'SELECT id, concept_id, title FROM lessons WHERE id = ?', c.req.param('lessonId'));
    if (!lesson) return fail(c, 404, 'Lesson not found.');
    const reflection = str(payload.reflection, 400);
    const now = nowIso();
    const existing = await one<{ status: string }>(c.env.DB, 'SELECT status FROM learning_progress WHERE student_id = ? AND lesson_id = ?', user.id, lesson.id);
    await run(
      c.env.DB,
      `INSERT INTO learning_progress (id, student_id, lesson_id, concept_id, status, reflection, started_at, completed_at)
       VALUES (?, ?, ?, ?, 'completed', ?, ?, ?)
       ON CONFLICT(student_id, lesson_id) DO UPDATE SET status = 'completed', reflection = excluded.reflection, completed_at = excluded.completed_at`,
      id('prog'), user.id, lesson.id, lesson.concept_id, reflection || null, now, now,
    );
    let xpGain = 0;
    if (!existing || existing.status !== 'completed') {
      const granted = await addXp(c.env.DB, user.id, 20, 'Foundation lesson completed', `lesson:${lesson.id}`);
      if (granted) xpGain = 20;
    }
    await touchStreak(c.env.DB, user.id);
    const newBadges = await awardAchievements(c.env.DB, user.id);
    const map = await conceptMap(c.env.DB, user.id, CONCEPT_BY_ID[lesson.concept_id]?.chapterId ?? CHAPTERS[0].id);
    const nextUp = await nextLessonStep(c.env.DB, user.id, lesson.concept_id);
    return c.json({
      ok: true,
      xpGain,
      newBadges,
      nextUp,
      note: 'Lesson completion is recorded, but the gap only closes when a reassessment shows you can use the concept. That keeps the map honest.',
      progressStatus: 'completed',
      conceptStatus: map.nodes.find((n) => n.conceptId === lesson.concept_id)?.status ?? 'unassessed',
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/assessments', async (c) => {
  try {
    const user = requireUser(c);
    const rows = await all<{ id: string; chapter_id: string; kind: string; status: string; score: number | null; correct_count: number; question_count: number; created_at: string; completed_at: string | null }>(
      c.env.DB,
      'SELECT id, chapter_id, kind, status, score, correct_count, question_count, created_at, completed_at FROM assessments WHERE student_id = ? ORDER BY created_at DESC LIMIT 20',
      user.id,
    );
    return c.json({ assessments: rows.map((r) => ({ ...r, chapterName: CHAPTER_BY_ID[r.chapter_id]?.name ?? r.chapter_id })) });
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/assessments', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const payload = (await body<Record<string, unknown>>(c)) ?? {};
    const profile = await getProfile(c, user.id);
    const chapterId = str(payload.chapterId, 40) || profile?.target_chapter_id || CHAPTERS[0].id;
    if (!CHAPTER_BY_ID[chapterId]) return fail(c, 404, 'Chapter not found.');
    let kind: 'diagnostic' | 'reassessment' = str(payload.kind, 20) === 'reassessment' ? 'reassessment' : 'diagnostic';

    if (kind === 'reassessment') {
      const initial = await one(c.env.DB, "SELECT id FROM assessments WHERE student_id = ? AND chapter_id = ? AND kind = 'diagnostic' AND status = 'completed' LIMIT 1", user.id, chapterId);
      if (!initial) {
        kind = 'diagnostic';
      }
    }

    const existing = await one<AssessmentRow>(db, "SELECT * FROM assessments WHERE student_id = ? AND chapter_id = ? AND status = 'in_progress' ORDER BY created_at DESC LIMIT 1", user.id, chapterId);
    if (existing) {
      const plan: DiagnosticPlan = JSON.parse(existing.plan);
      const pending = outstandingQuestion(plan);
      if (pending) {
        return c.json({ assessmentId: existing.id, resumed: true, question: publicQuestion(pending, plan.answers.length + 1, probeConceptFor(plan, pending.id) ? 'probe' : 'core', probeConceptFor(plan, pending.id)), answered: plan.answers.length, maxQuestions: plan.maxQuestions });
      }
      const served = nextQuestion(plan);
      await run(db, 'UPDATE assessments SET plan = ? WHERE id = ?', JSON.stringify(plan), existing.id);
      if (!served) return fail(c, 409, 'This assessment has no questions left. Start a new attempt.');
      return c.json({ assessmentId: existing.id, resumed: true, question: publicQuestion(served.question, plan.answers.length + 1, served.reason, served.probedConceptId), answered: plan.answers.length, maxQuestions: plan.maxQuestions });
    }

    const previous = await all<{ plan: string }>(db, "SELECT plan FROM assessments WHERE student_id = ? AND chapter_id = ? AND status = 'completed'", user.id, chapterId);
    const exclude = new Set<string>();
    if (kind === 'reassessment') {
      for (const row of previous) {
        const prior: DiagnosticPlan = JSON.parse(row.plan);
        prior.served.forEach((qid) => exclude.add(qid));
      }
    }
    const gaps = await gapRows(db, user.id);
    const focus = kind === 'reassessment'
      ? gaps.filter((g) => g.status === 'open').map((g) => g.concept_id)
      : [];

    const plan = startPlan(chapterId, kind, { excludeQuestionIds: [...exclude], focusConceptIds: focus });
    const served = nextQuestion(plan);
    if (!served) return fail(c, 500, 'No questions are available for this chapter.');
    const assessmentId = id('asmt');
    await run(
      db,
      'INSERT INTO assessments (id, student_id, chapter_id, kind, status, plan, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      assessmentId, user.id, chapterId, kind, 'in_progress', JSON.stringify(plan), nowIso(),
    );
    return c.json({
      assessmentId,
      resumed: false,
      kind,
      question: publicQuestion(served.question, 1, served.reason, served.probedConceptId),
      answered: 0,
      maxQuestions: plan.maxQuestions,
      intro: kind === 'diagnostic'
        ? 'We start with a few chapter questions. If an answer goes wrong, we ask one quick confirmation question to find the missing foundation.'
        : 'This reassessment re-checks the concepts you have been working on, plus the same core coverage as your first diagnostic.',
    }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/assessments/:assessmentId/answers', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const assessment = await loadAssessment(c, c.req.param('assessmentId'), user.id);
    if (assessment instanceof Response) return assessment;
    if (assessment.status !== 'in_progress') return fail(c, 409, 'This assessment is already complete.');

    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const questionId = str(payload.questionId, 60);
    const answer = typeof payload.answer === 'string' ? payload.answer.slice(0, 200) : '';
    if (!questionId) return fail(c, 422, 'A question is required.');
    if (!answer.trim()) return fail(c, 422, 'Please enter an answer before continuing.');

    const plan: DiagnosticPlan = JSON.parse(assessment.plan);
    const pending = outstandingQuestion(plan);
    if (!pending) return fail(c, 409, 'No question is waiting for an answer. Reload the assessment.');
    if (pending.id !== questionId) return fail(c, 409, 'That question is no longer active. Reload the assessment.');

    const probedConceptId = probeConceptFor(plan, questionId);
    const verdict = recordAnswer(plan, pending, answer, probedConceptId);
    await run(db, 'UPDATE assessments SET plan = ? WHERE id = ?', JSON.stringify(plan), assessment.id);

    const feedback = {
      questionId,
      prompt: pending.prompt,
      conceptName: CONCEPT_BY_ID[pending.conceptId]?.name ?? pending.conceptId,
      isCorrect: verdict.isCorrect,
      correctAnswer: verdict.canonical,
      explanation: pending.explanation,
      misconception: verdict.misconception,
      implicatedConceptName: verdict.isCorrect ? null : verdict.implicatedConceptName,
      probeConfirmed: verdict.probeConfirmed,
      reason: probedConceptId ? 'confirmation' : 'core',
    };

    if (plan.answers.length >= plan.maxQuestions) {
      const response = await finaliseAssessment(c, assessment, plan);
      const data = (await response.json()) as Record<string, unknown>;
      return c.json({ ...data, feedback });
    }

    const served = nextQuestion(plan);
    await run(db, 'UPDATE assessments SET plan = ? WHERE id = ?', JSON.stringify(plan), assessment.id);
    if (!served) {
      const response = await finaliseAssessment(c, assessment, plan);
      const data = (await response.json()) as Record<string, unknown>;
      return c.json({ ...data, feedback });
    }

    return c.json({
      feedback,
      done: false,
      next: publicQuestion(served.question, plan.answers.length + 1, served.reason, served.probedConceptId),
      progress: { answered: plan.answers.length, maxQuestions: plan.maxQuestions },
      probeReason: served.reason === 'probe' ? plan.probes.at(-1)?.conceptId ?? null : null,
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/assessments/:assessmentId', async (c) => {
  try {
    const user = requireUser(c);
    const assessment = await loadAssessment(c, c.req.param('assessmentId'), user.id);
    if (assessment instanceof Response) return assessment;
    if (assessment.status === 'completed') return c.json({ assessmentId: assessment.id, status: 'completed', kind: assessment.kind });
    const plan: DiagnosticPlan = JSON.parse(assessment.plan);
    let pending = outstandingQuestion(plan);
    let reason: 'core' | 'probe' = pending && probeConceptFor(plan, pending.id) ? 'probe' : 'core';
    let probedConceptId = pending ? probeConceptFor(plan, pending.id) : null;
    if (!pending) {
      const served = nextQuestion(plan);
      await run(c.env.DB, 'UPDATE assessments SET plan = ? WHERE id = ?', JSON.stringify(plan), assessment.id);
      if (!served) return c.json({ assessmentId: assessment.id, status: 'in_progress', kind: assessment.kind, question: null, answered: plan.answers.length, maxQuestions: plan.maxQuestions });
      pending = served.question;
      reason = served.reason;
      probedConceptId = served.probedConceptId;
    }
    return c.json({
      assessmentId: assessment.id,
      status: 'in_progress',
      kind: assessment.kind,
      chapterId: assessment.chapter_id,
      question: publicQuestion(pending, plan.answers.length + 1, reason, probedConceptId),
      answered: plan.answers.length,
      maxQuestions: plan.maxQuestions,
    });
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/assessments/:assessmentId/result', async (c) => {
  try {
    const user = requireUser(c);
    const assessment = await loadAssessment(c, c.req.param('assessmentId'), user.id);
    if (assessment instanceof Response) return assessment;
    if (assessment.status !== 'completed') return fail(c, 409, 'Finish the assessment to see the report.');
    return c.json(await buildResult(c, assessment));
  } catch (error) {
    return clientError(c, error);
  }
});

student.get('/progress', async (c) => {
  try {
    const user = requireUser(c);
    const profile = await getProfile(c, user.id);
    const chapterId = profile?.target_chapter_id || CHAPTERS[0].id;
    const comparison = await comparisonFor(c.env.DB, user.id, chapterId);
    const map = await conceptMap(c.env.DB, user.id, chapterId);
    const gaps = await studentGaps(c.env.DB, user.id);
    const lessons = await all<{ lesson_id: string; title: string; concept_id: string; completed_at: string }>(
      c.env.DB,
      `SELECT p.lesson_id, l.title, p.concept_id, p.completed_at FROM learning_progress p JOIN lessons l ON l.id = p.lesson_id
        WHERE p.student_id = ? AND p.status = 'completed' ORDER BY p.completed_at DESC`,
      user.id,
    );
    const assessments = await all<{ id: string; kind: string; score: number; correct_count: number; question_count: number; completed_at: string }>(
      c.env.DB,
      "SELECT id, kind, score, correct_count, question_count, completed_at FROM assessments WHERE student_id = ? AND status = 'completed' ORDER BY completed_at",
      user.id,
    );
    return c.json({
      chapterId,
      comparison,
      nodes: map.nodes,
      gaps: gaps.filter((g) => g.status === 'open'),
      resolvedGaps: gaps.filter((g) => g.status === 'resolved'),
      lessons: lessons.map((l) => ({ ...l, conceptName: CONCEPT_BY_ID[l.concept_id]?.name ?? l.concept_id })),
      assessments: assessments.map((a) => ({ id: a.id, kind: a.kind, score: a.score, correct: a.correct_count, total: a.question_count, date: a.completed_at })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

// --------------------------------- planner ---------------------------------

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABEL: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

interface SlotRow { id: string; day: string; start_min: number; end_min: number; label: string; kind: string; concept_id: string | null; source: string }

// Sessions already placed (saved slots plus suggestions in the same batch).
type BusySlot = { day: string; start_min: number; end_min: number };

// The product is built for India, so planner days and times follow IST (UTC+5:30)
// rather than the Worker's UTC clock.
const IST_OFFSET_MIN = 330;

function localClock(): { day: string; minutes: number } {
  const shifted = new Date(Date.now() + IST_OFFSET_MIN * 60_000);
  return { day: DAYS[(shifted.getUTCDay() + 6) % 7], minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes() };
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function freeWindows(slots: BusySlot[], day: string, windows: [number, number][], duration: number): { start: number; end: number }[] {
  const existing = slots.filter((s) => s.day === day);
  const found: { start: number; end: number }[] = [];
  for (const [from, to] of windows) {
    let cursor = from;
    while (cursor + duration <= to) {
      const end = cursor + duration;
      if (!existing.some((s) => overlaps(cursor, end, s.start_min, s.end_min))) {
        found.push({ start: cursor, end });
        break;
      }
      cursor += 15;
    }
  }
  return found;
}

async function plannerPayload(c: any, userId: string) {
  const slots = await all<SlotRow>(c.env.DB, 'SELECT id, day, start_min, end_min, label, kind, concept_id, source FROM timetable_slots WHERE student_id = ? ORDER BY start_min', userId);
  const gaps = (await studentGaps(c.env.DB, userId)).filter((g) => g.status === 'open');
  const clock = localClock();
  const todayIndex = DAYS.indexOf(clock.day);
  const orderedDays = [...DAYS.slice(todayIndex), ...DAYS.slice(0, todayIndex)];
  // Suggestions must not reuse each other's windows, or auto-scheduling would
  // insert overlapping sessions in one batch.
  const taken: BusySlot[] = slots.map((s) => ({ day: s.day, start_min: s.start_min, end_min: s.end_min }));
  const suggestions: { conceptId: string; conceptName: string; day: string; startMin: number; endMin: number; label: string; reason: string }[] = [];

  for (const gap of gaps.slice(0, 3)) {
    if (slots.some((s) => s.kind === 'revision' && s.concept_id === gap.conceptId)) continue;
    for (const day of orderedDays) {
      const windows: [number, number][] = day === 'sat' || day === 'sun' ? [[540, 720], [960, 1200]] : [[960, 1200]];
      // Never suggest a session earlier than now on the current day.
      const usable = day === clock.day
        ? windows
            .map(([from, to]) => [Math.max(from, Math.ceil(clock.minutes / 15) * 15), to] as [number, number])
            .filter(([from, to]) => from < to)
        : windows;
      const [free] = freeWindows(taken, day, usable, 40);
      if (free) {
        suggestions.push({
          conceptId: gap.conceptId, conceptName: gap.conceptName, day, startMin: free.start, endMin: free.end,
          label: `Revision · ${gap.conceptName}`,
          reason: `Open gap with ${Math.round(gap.confidence * 100)}% confidence${gap.prerequisiteChain.length ? `; build on ${gap.prerequisiteChain.at(-1)} first` : ''}.`,
        });
        taken.push({ day, start_min: free.start, end_min: free.end });
        break;
      }
    }
  }

  return {
    slots: slots.map((s) => ({ ...s, conceptName: s.concept_id ? CONCEPT_BY_ID[s.concept_id]?.name ?? null : null, dayLabel: DAY_LABEL[s.day], startLabel: minutesToLabel(s.start_min), endLabel: minutesToLabel(s.end_min) })),
    suggestions,
    days: DAYS.map((d) => ({ id: d, label: DAY_LABEL[d] })),
  };
}

student.get('/planner', async (c) => {
  try {
    const user = requireUser(c);
    return c.json(await plannerPayload(c, user.id));
  } catch (error) {
    return clientError(c, error);
  }
});

type SlotInput =
  | { ok: false; error: string }
  | { ok: true; value: { day: string; start: number; end: number; label: string; kind: string; conceptId: string | null } };

function validateSlot(payload: Record<string, unknown>): SlotInput {
  const day = str(payload.day, 3).toLowerCase();
  const start = num(payload.startMin);
  const end = num(payload.endMin);
  const label = str(payload.label, 80);
  const kind = str(payload.kind, 12) || 'revision';
  const conceptId = str(payload.conceptId, 40) || null;
  if (!DAYS.includes(day)) return { ok: false, error: 'Choose a valid day.' };
  if (start === null || end === null) return { ok: false, error: 'Start and end times are required.' };
  if (!Number.isInteger(start) || !Number.isInteger(end)) return { ok: false, error: 'Times must be whole minutes.' };
  if (start < 300 || end > 1380) return { ok: false, error: 'Sessions must fall between 5:00 AM and 11:00 PM.' };
  if (end - start < 15) return { ok: false, error: 'A session must be at least 15 minutes long.' };
  if (end - start > 240) return { ok: false, error: 'Keep sessions under 4 hours.' };
  if (!label) return { ok: false, error: 'Give the session a label.' };
  if (!['school', 'revision', 'free'].includes(kind)) return { ok: false, error: 'Invalid session type.' };
  if (conceptId && !CONCEPT_BY_ID[conceptId]) return { ok: false, error: 'Unknown concept.' };
  return { ok: true, value: { day, start, end, label, kind, conceptId } };
}

async function slotConflict(c: any, userId: string, day: string, start: number, end: number, ignoreId?: string) {
  const rows = await all<SlotRow>(c.env.DB, 'SELECT id, day, start_min, end_min, label, kind, concept_id, source FROM timetable_slots WHERE student_id = ? AND day = ?', userId, day);
  return rows.find((s) => s.id !== ignoreId && overlaps(start, end, s.start_min, s.end_min)) ?? null;
}

student.post('/planner/slots', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const parsed = validateSlot(payload);
    if (!parsed.ok) return fail(c, 422, parsed.error);
    const { day, start, end, label, kind, conceptId } = parsed.value;
    const conflict = await slotConflict(c, user.id, day, start, end);
    if (conflict) return fail(c, 409, `This overlaps "${conflict.label}" (${minutesToLabel(conflict.start_min)}–${minutesToLabel(conflict.end_min)}).`);
    const slotId = id('slot');
    await run(
      c.env.DB,
      "INSERT INTO timetable_slots (id, student_id, day, start_min, end_min, label, kind, concept_id, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?)",
      slotId, user.id, day, start, end, label, kind, conceptId, nowIso(),
    );
    return c.json({ ok: true, slotId }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

student.put('/planner/slots/:slotId', async (c) => {
  try {
    const user = requireUser(c);
    const existing = await one<SlotRow>(c.env.DB, 'SELECT id, day, start_min, end_min, label, kind, concept_id, source FROM timetable_slots WHERE id = ? AND student_id = ?', c.req.param('slotId'), user.id);
    if (!existing) return fail(c, 404, 'Session not found.');
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const merged = {
      day: payload.day ?? existing.day,
      startMin: payload.startMin ?? existing.start_min,
      endMin: payload.endMin ?? existing.end_min,
      label: payload.label ?? existing.label,
      kind: payload.kind ?? existing.kind,
      conceptId: payload.conceptId ?? existing.concept_id,
    };
    const parsed = validateSlot(merged);
    if (!parsed.ok) return fail(c, 422, parsed.error);
    const { day, start, end, label, kind, conceptId } = parsed.value;
    const conflict = await slotConflict(c, user.id, day, start, end, existing.id);
    if (conflict) return fail(c, 409, `This overlaps "${conflict.label}".`);
    await run(c.env.DB, 'UPDATE timetable_slots SET day = ?, start_min = ?, end_min = ?, label = ?, kind = ?, concept_id = ? WHERE id = ? AND student_id = ?',
      day, start, end, label, kind, conceptId, existing.id, user.id);
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

student.delete('/planner/slots/:slotId', async (c) => {
  try {
    const user = requireUser(c);
    const result = await run(c.env.DB, 'DELETE FROM timetable_slots WHERE id = ? AND student_id = ?', c.req.param('slotId'), user.id);
    if (!result.meta.changes) return fail(c, 404, 'Session not found.');
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/planner/generate', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const insights = await plannerPayload(c, user.id);
    if (!insights.suggestions.length) {
      return fail(c, 409, 'No revision sessions are needed right now, or every open gap already has a scheduled session.');
    }
    const created: string[] = [];
    for (const suggestion of insights.suggestions) {
      // Re-check right before inserting in case the timetable changed since the payload was built.
      const conflict = await slotConflict(c, user.id, suggestion.day, suggestion.startMin, suggestion.endMin);
      if (conflict) continue;
      await run(
        db,
        "INSERT INTO timetable_slots (id, student_id, day, start_min, end_min, label, kind, concept_id, source, created_at) VALUES (?, ?, ?, ?, ?, ?, 'revision', ?, 'ai', ?)",
        id('slot'), user.id, suggestion.day, suggestion.startMin, suggestion.endMin, suggestion.label, suggestion.conceptId, nowIso(),
      );
      created.push(`${DAY_LABEL[suggestion.day]} ${minutesToLabel(suggestion.startMin)} · ${suggestion.conceptName}`);
    }
    if (!created.length) {
      return fail(c, 409, 'No revision sessions are needed right now, or every open gap already has a scheduled session.');
    }
    return c.json({ ok: true, created });
  } catch (error) {
    return clientError(c, error);
  }
});

// ------------------------------- achievements -------------------------------

student.get('/achievements', async (c) => {
  try {
    const user = requireUser(c);
    const profile = await getProfile(c, user.id);
    const earned = await all<{ badge_key: string; awarded_at: string }>(c.env.DB, 'SELECT badge_key, awarded_at FROM achievements WHERE student_id = ?', user.id);
    const xpLog = await all<{ amount: number; reason: string; created_at: string }>(c.env.DB, 'SELECT amount, reason, created_at FROM xp_events WHERE student_id = ? ORDER BY created_at DESC LIMIT 15', user.id);
    const level = levelFromXp(profile?.xp ?? 0);
    const lessons = await one<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM learning_progress WHERE student_id = ? AND status = 'completed'", user.id);
    const answers = await one<{ n: number }>(
      c.env.DB,
      "SELECT COUNT(*) AS n FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id WHERE a.student_id = ? AND a.status = 'completed'",
      user.id,
    );
    const week = await streakWeek(c.env.DB, user.id);
    const reads = await one<{ n: number }>(c.env.DB, 'SELECT COUNT(DISTINCT topic_id) AS n FROM topic_reads WHERE student_id = ?', user.id);
    return c.json({
      xp: profile?.xp ?? 0,
      level: level.level,
      xpIntoLevel: level.into,
      xpForNextLevel: level.next,
      streak: profile?.streak ?? 0,
      streakDays: week.days,
      readToday: week.readToday,
      activeDays: week.activeDays,
      topicsRead: reads?.n ?? 0,
      badges: BADGES.map((badge) => ({ ...badge, earnedAt: earned.find((e) => e.badge_key === badge.key)?.awarded_at ?? null })),
      xpLog,
      stats: { lessonsCompleted: lessons?.n ?? 0, answersAnswered: answers?.n ?? 0 },
    });
  } catch (error) {
    return clientError(c, error);
  }
});

// ----------------------------------- tutor ----------------------------------

student.get('/tutor/history', async (c) => {
  try {
    const user = requireUser(c);
    const messages = await all<{ id: string; role: string; content: string; concept_id: string | null; created_at: string }>(
      c.env.DB,
      'SELECT id, role, content, concept_id, created_at FROM tutor_messages WHERE student_id = ? ORDER BY created_at LIMIT 100',
      user.id,
    );
    return c.json({ messages });
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/language', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const language = str(payload.language, 5);
    if (!isLanguage(language)) return fail(c, 422, 'Choose one of the supported languages.');
    const result = await run(c.env.DB, 'UPDATE student_profiles SET language = ? WHERE user_id = ?', language, user.id);
    if (!result.meta.changes) return fail(c, 404, 'Student profile not found.');
    return c.json({ ok: true, language });
  } catch (error) {
    return clientError(c, error);
  }
});

// -------------------------------- check-in ----------------------------------

interface CheckinRow {
  id: string;
  challenges: string;
  biggest: string | null;
  note: string | null;
  created_at: string;
}

function checkinView(row: CheckinRow) {
  let challenges: string[] = [];
  try {
    const parsed = JSON.parse(row.challenges);
    if (Array.isArray(parsed)) challenges = parsed.filter(isChallengeId);
  } catch {
    challenges = [];
  }
  return { id: row.id, challenges, biggest: row.biggest, note: row.note, createdAt: row.created_at };
}

student.get('/checkin', async (c) => {
  try {
    const user = requireUser(c);
    const rows = await all<CheckinRow>(
      c.env.DB,
      'SELECT id, challenges, biggest, note, created_at FROM student_checkins WHERE student_id = ? ORDER BY created_at DESC LIMIT 6',
      user.id,
    );
    return c.json({ latest: rows[0] ? checkinView(rows[0]) : null, history: rows.map(checkinView) });
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/checkin', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const raw = Array.isArray(payload.challenges) ? payload.challenges : [];
    const challenges = [...new Set(raw.filter(isChallengeId))];
    if (!challenges.length) return fail(c, 422, 'Choose at least one thing that makes learning harder for you.');
    if (challenges.length > LEARNING_CHALLENGES.length) return fail(c, 422, 'Too many options selected.');
    const biggest = str(payload.biggest, 40);
    if (biggest && !challenges.includes(biggest)) return fail(c, 422, 'The biggest obstacle must be one you selected.');
    const note = str(payload.note, 300);
    const recordId = id('chk');
    const createdAt = nowIso();
    await run(
      c.env.DB,
      'INSERT INTO student_checkins (id, student_id, challenges, biggest, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      recordId, user.id, JSON.stringify(challenges), biggest || null, note || null, createdAt,
    );
    return c.json(
      {
        ok: true,
        latest: { id: recordId, challenges, biggest: biggest || null, note: note || null, createdAt },
        teachingMoves: challenges.map((challengeId) => ({
          challengeId,
          teachingMove: LEARNING_CHALLENGES.find((challenge) => challenge.id === challengeId)?.teachingMove ?? '',
        })),
      },
      201,
    );
  } catch (error) {
    return clientError(c, error);
  }
});

student.post('/tutor', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const message = str(payload.message, 1000);
    const image = typeof payload.image === 'string' ? payload.image.trim() : '';
    if (image.length > 3_000_000) return fail(c, 422, 'That photo is too large. Take a smaller picture.');
    if (image && !/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(image)) {
      return fail(c, 422, 'The photo could not be read. Try another picture.');
    }
    if (message.length < 1 && !image) return fail(c, 422, 'Ask a question first.');
    if (message.length > 900) return fail(c, 422, 'Please keep questions under 900 characters.');
    // A photo can be the whole question.
    const question = message || 'Please help me with the question in this photo.';
    const requestedConcept = str(payload.conceptId, 40);
    const requestedLanguage = str(payload.language, 5);
    const profile = await getProfile(c, user.id);
    const preferredLanguage = isLanguage(requestedLanguage) ? requestedLanguage : profile?.language ?? 'en';
    const gaps = (await studentGaps(db, user.id)).filter((g) => g.status === 'open');
    const focus = CONCEPT_BY_ID[requestedConcept] ? requestedConcept : gaps[0]?.conceptId ?? null;
    const recentMistakes = await all<{ prompt: string }>(
      db,
      `SELECT q.prompt FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id JOIN questions q ON q.id = i.question_id
        WHERE a.student_id = ? AND i.is_correct = 0 AND a.status = 'completed' ORDER BY i.created_at DESC LIMIT 3`,
      user.id,
    );

    const history = await all<{ role: 'user' | 'assistant'; content: string }>(
      db,
      'SELECT role, content FROM tutor_messages WHERE student_id = ? ORDER BY created_at DESC LIMIT 8',
      user.id,
    );

    await run(db, 'INSERT INTO tutor_messages (id, student_id, role, content, concept_id, mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id('msg'), user.id, 'user', question, focus, 'chat', nowIso());

    const reply = await tutorReply(c.env, {
      studentName: user.name,
      classLevel: profile?.class_level ?? 8,
      language: preferredLanguage,
      learningPref: profile?.learning_pref ?? 'stepwise',
      focusConceptId: focus,
      openGaps: gaps.map((g) => ({ conceptId: g.conceptId, name: g.conceptName, confidence: g.confidence })),
      recentMistakes: recentMistakes.map((m) => m.prompt),
    }, history.reverse(), question, image || undefined);

    await run(db, 'INSERT INTO tutor_messages (id, student_id, role, content, concept_id, mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id('msg'), user.id, 'assistant', reply.reply, reply.conceptId, reply.source, nowIso());

    return c.json(reply);
  } catch (error) {
    return clientError(c, error);
  }
});

export default student;
