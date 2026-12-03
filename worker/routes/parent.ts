import { Hono } from 'hono';
import type { AppEnv } from '../http.ts';
import { body, clientError, fail, requireUser, str } from '../http.ts';
import { all, one, run } from '../db.ts';
import { CONCEPT_BY_ID, DEMO } from '../curriculum.ts';
import { comparisonFor, conceptMap, studentGaps } from '../analytics.ts';
import { linkParentToStudent, parentCanSeeStudent, studentsForParent } from '../auth.ts';
import { levelFromXp } from '../gamification.ts';

const parent = new Hono<AppEnv>();

parent.get('/children', async (c) => {
  try {
    const user = requireUser(c);
    const children = await studentsForParent(c.env.DB, user.id);
    const enriched = [];
    for (const child of children) {
      const profile = await one<{ target_chapter_id: string; xp: number }>(c.env.DB, 'SELECT target_chapter_id, xp FROM student_profiles WHERE user_id = ?', child.id);
      const comparison = await comparisonFor(c.env.DB, child.id, profile?.target_chapter_id || DEMO.chapterId);
      const gaps = await one<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM learning_gaps WHERE student_id = ? AND status = 'open'", child.id);
      enriched.push({
        id: child.id, name: child.name, classLevel: child.class_level,
        latestScore: comparison.latest?.score ?? null,
        initialScore: comparison.initial?.score ?? null,
        improvement: comparison.improvementPoints,
        openGaps: gaps?.n ?? 0,
        level: levelFromXp(profile?.xp ?? 0).level,
      });
    }
    return c.json({ children: enriched });
  } catch (error) {
    return clientError(c, error);
  }
});

parent.post('/link', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const code = str(payload.code, 40);
    if (!code) return fail(c, 422, "Enter your child's personal link code.");
    const name = await linkParentToStudent(c.env.DB, user.id, code);
    if (!name) return fail(c, 404, 'No student matches that link code.');
    return c.json({ ok: true, child: name }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

parent.delete('/link/:studentId', async (c) => {
  try {
    const user = requireUser(c);
    const result = await run(c.env.DB, 'DELETE FROM parent_links WHERE parent_id = ? AND student_id = ?', user.id, c.req.param('studentId'));
    if (!result.meta.changes) return fail(c, 404, 'That child is not linked to your account.');
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

parent.get('/children/:studentId', async (c) => {
  try {
    const user = requireUser(c);
    const studentId = c.req.param('studentId');
    if (!(await parentCanSeeStudent(c.env.DB, user.id, studentId))) return fail(c, 403, 'You can only view children linked to your account.');
    const student = await one<{ id: string; name: string; class_level: number; board: string; target_chapter_id: string; xp: number; streak: number }>(
      c.env.DB,
      'SELECT u.id, u.name, sp.class_level, sp.board, sp.target_chapter_id, sp.xp, sp.streak FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = ?',
      studentId,
    );
    if (!student) return fail(c, 404, 'Student not found.');
    const chapterId = student.target_chapter_id || DEMO.chapterId;
    const map = await conceptMap(c.env.DB, studentId, chapterId);
    const gaps = (await studentGaps(c.env.DB, studentId)).filter((g) => g.status === 'open');
    const comparison = await comparisonFor(c.env.DB, studentId, chapterId);
    const lessons = await all<{ title: string; concept_id: string; completed_at: string }>(
      c.env.DB,
      `SELECT l.title, p.concept_id, p.completed_at FROM learning_progress p JOIN lessons l ON l.id = p.lesson_id
        WHERE p.student_id = ? AND p.status = 'completed' ORDER BY p.completed_at DESC`,
      studentId,
    );
    const assessments = await all<{ id: string; kind: string; score: number; question_count: number; completed_at: string }>(
      c.env.DB,
      "SELECT id, kind, score, question_count, completed_at FROM assessments WHERE student_id = ? AND status = 'completed' ORDER BY completed_at DESC LIMIT 8",
      studentId,
    );
    const revisionSlots = await all<{ day: string; start_min: number; end_min: number; label: string; concept_id: string | null }>(
      c.env.DB,
      "SELECT day, start_min, end_min, label, concept_id FROM timetable_slots WHERE student_id = ? AND kind = 'revision' ORDER BY day, start_min",
      studentId,
    );
    const strong = map.nodes.filter((n) => n.status === 'strong');
    const practice = map.nodes.filter((n) => n.status === 'practice');
    const lessonFor = async (conceptId: string) =>
      one<{ id: string; title: string }>(c.env.DB, 'SELECT id, title FROM lessons WHERE concept_id = ?', conceptId);

    const revisionActivities = [];
    for (const gap of gaps.slice(0, 4)) {
      const lesson = await lessonFor(gap.conceptId);
      revisionActivities.push({
        conceptId: gap.conceptId,
        conceptName: gap.conceptName,
        action: lesson ? `15 minutes with the lesson "${lesson.title}"` : 'Review this concept with the tutor',
        lessonId: lesson?.id ?? null,
        confidence: gap.confidence,
        why: `Assessment evidence (${Math.round(gap.confidence * 100)}% confidence) shows this foundation needs rebuilding.`,
      });
    }

    const summaryLines: string[] = [];
    if (!comparison.initial) {
      summaryLines.push(`${student.name} has not completed a diagnostic yet, so there is no performance summary to show. The student portal has a short diagnostic ready.`);
    } else {
      summaryLines.push(
        `${student.name} scored ${comparison.initial.score}% on the initial diagnostic${
          comparison.latest ? ` and ${comparison.latest.score}% on the most recent reassessment (${comparison.improvementPoints! >= 0 ? '+' : ''}${comparison.improvementPoints} percentage points)` : ''
        }.`,
      );
      if (strong.length) {
        summaryLines.push(`Strongest concepts right now: ${strong.slice(0, 3).map((n) => n.name).join(', ')}.`);
      }
      if (gaps.length) {
        summaryLines.push(
          `The main foundation to rebuild is ${gaps[0].conceptName}${gaps[1] ? `, followed by ${gaps[1].conceptName}` : ''}. ${
            lessons.length ? `${lessons.length} foundation lesson${lessons.length > 1 ? 's have' : ' has'} been completed so far.` : 'No foundation lesson has been completed yet.'
          }`,
        );
      } else {
        summaryLines.push('No open knowledge gaps are recorded — the next step is to keep practising so understanding stays strong.');
      }
      summaryLines.push(
        `${student.name} has answered ${assessments.reduce((sum, a) => sum + a.question_count, 0)} core diagnostic questions across ${assessments.length} assessment${
          assessments.length === 1 ? '' : 's'
        }. Improvement is measured again after each reassessment, never from a single answer.`,
      );
    }

    return c.json({
      child: { ...student, chapterId, level: levelFromXp(student.xp).level },
      map,
      gaps,
      comparison,
      lessons: lessons.map((l) => ({ ...l, conceptName: CONCEPT_BY_ID[l.concept_id]?.name ?? l.concept_id })),
      assessments,
      revisionActivities,
      revisionSlots: revisionSlots.map((s) => ({ ...s, conceptName: s.concept_id ? CONCEPT_BY_ID[s.concept_id]?.name ?? null : null })),
      summary: summaryLines,
      practiceConcepts: practice.map((n) => ({ conceptId: n.conceptId, name: n.name, masteryPercent: n.masteryPercent })),
      strongConcepts: strong.map((n) => ({ conceptId: n.conceptId, name: n.name, masteryPercent: n.masteryPercent })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

export default parent;
