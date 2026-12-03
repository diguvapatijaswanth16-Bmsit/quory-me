import { Hono } from 'hono';
import type { AppEnv } from '../http.ts';
import { body, clientError, fail, requireUser, str } from '../http.ts';
import { all, id, nowIso, one, randomCode, run } from '../db.ts';
import { CHAPTER_BY_ID, CHAPTERS, CONCEPT_BY_ID, DEMO, defaultChapterForClass } from '../curriculum.ts';
import { classAnalytics, classStudents, comparisonFor, conceptMap, studentGaps } from '../analytics.ts';
import { teacherCanSeeStudent, teacherOwnsClass } from '../auth.ts';
import { LEARNING_CHALLENGES, isChallengeId } from '../../shared/challenges.ts';

const teacher = new Hono<AppEnv>();

teacher.get('/overview', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const classes = await all<{ id: string; name: string; join_code: string; class_level: number; subject_id: string }>(
      db,
      'SELECT id, name, join_code, class_level, subject_id FROM classes WHERE teacher_id = ? ORDER BY class_level DESC, created_at DESC',
      user.id,
    );
    const summaries = [];
    for (const cls of classes) {
      const count = await one<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM class_members WHERE class_id = ?', cls.id);
      const students = await classStudents(db, cls.id);
      const assessed = students.filter((s) => s.latestScore !== null);
      const needsSupport = students.filter((s) => s.needsSupport);
      const openGaps = await one<{ n: number }>(
        db,
        `SELECT COUNT(*) AS n FROM learning_gaps g JOIN class_members m ON m.student_id = g.student_id
          WHERE m.class_id = ? AND g.status = 'open'`,
        cls.id,
      );
      const avg = assessed.length ? Math.round(assessed.reduce((sum, s) => sum + (s.latestScore ?? 0), 0) / assessed.length) : null;
      summaries.push({
        ...cls,
        studentCount: count?.n ?? 0,
        assessedCount: assessed.length,
        averageScore: avg,
        needsSupport: needsSupport.length,
        openGaps: openGaps?.n ?? 0,
      });
    }
    const assignments = await all<{ id: string; class_id: string; title: string; kind: string; concept_id: string | null; due_date: string | null; created_at: string }>(
      db,
      `SELECT a.id, a.class_id, a.title, a.kind, a.concept_id, a.due_date, a.created_at FROM assignments a
        JOIN classes cl ON cl.id = a.class_id WHERE cl.teacher_id = ? ORDER BY a.created_at DESC LIMIT 10`,
      user.id,
    );
    return c.json({ classes: summaries, assignments: assignments.map((a) => ({ ...a, conceptName: a.concept_id ? CONCEPT_BY_ID[a.concept_id]?.name ?? null : null })) });
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.post('/classes', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const name = str(payload.name, 80);
    if (name.length < 3) return fail(c, 422, 'Give the class a name of at least 3 characters.');
    const classLevel = Number(payload.classLevel ?? 8);
    if (!Number.isInteger(classLevel) || classLevel < 5 || classLevel > 12) return fail(c, 422, 'Class level must be between 5 and 12.');
    let joinCode = `PL${randomCode(4)}-${randomCode(3)}`;
    for (let attempt = 0; attempt < 5; attempt++) {
      if (!(await one(c.env.DB, 'SELECT 1 AS x FROM classes WHERE join_code = ?', joinCode))) break;
      joinCode = `PL${randomCode(4)}-${randomCode(3)}`;
    }
    const classId = id('cls');
    await run(c.env.DB, "INSERT INTO classes (id, teacher_id, name, subject_id, class_level, join_code, created_at) VALUES (?, ?, ?, 'sub_math', ?, ?, ?)",
      classId, user.id, name, classLevel, joinCode, nowIso());
    return c.json({ ok: true, classId, joinCode }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.get('/classes/:classId', async (c) => {
  try {
    const user = requireUser(c);
    const classId = c.req.param('classId');
    if (!(await teacherOwnsClass(c.env.DB, user.id, classId))) return fail(c, 404, 'Class not found.');
    // Default to the chapter written for the class level, so a Class 6 or 7
    // class opens on content it has actually been assessed on.
    const cls = await one<{ class_level: number }>(c.env.DB, 'SELECT class_level FROM classes WHERE id = ?', classId);
    const chapterId = str(c.req.query('chapterId'), 40) || defaultChapterForClass(cls?.class_level ?? 8);
    const analytics = await classAnalytics(c.env.DB, classId, chapterId);
    const assignments = await all<{ id: string; title: string; kind: string; concept_id: string | null; chapter_id: string | null; instructions: string | null; due_date: string | null; created_at: string }>(
      c.env.DB,
      'SELECT id, title, kind, concept_id, chapter_id, instructions, due_date, created_at FROM assignments WHERE class_id = ? ORDER BY created_at DESC',
      classId,
    );
    return c.json({
      ...analytics,
      chapterId,
      chapters: CHAPTERS.map((ch) => ({ id: ch.id, name: ch.name })),
      assignments: assignments.map((a) => ({ ...a, conceptName: a.concept_id ? CONCEPT_BY_ID[a.concept_id]?.name ?? null : null })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.post('/classes/:classId/students', async (c) => {
  try {
    const user = requireUser(c);
    const classId = c.req.param('classId');
    if (!(await teacherOwnsClass(c.env.DB, user.id, classId))) return fail(c, 404, 'Class not found.');
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const lookup = str(payload.value, 160);
    if (!lookup) return fail(c, 422, 'Enter the student email or personal link code.');
    const student = await one<{ id: string; name: string; role: string }>(
      c.env.DB,
      `SELECT u.id, u.name, u.role FROM users u LEFT JOIN student_profiles sp ON sp.user_id = u.id
        WHERE u.email = ? OR UPPER(sp.link_code) = UPPER(?)`,
      lookup.toLowerCase(),
      lookup,
    );
    if (!student || student.role !== 'student') return fail(c, 404, 'No student matches that email or link code.');
    const existing = await one(c.env.DB, 'SELECT 1 AS x FROM class_members WHERE class_id = ? AND student_id = ?', classId, student.id);
    if (existing) return fail(c, 409, `${student.name} is already in this class.`);
    await run(c.env.DB, 'INSERT INTO class_members (class_id, student_id, created_at) VALUES (?, ?, ?)', classId, student.id, nowIso());
    return c.json({ ok: true, student: { id: student.id, name: student.name } }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.delete('/classes/:classId/students/:studentId', async (c) => {
  try {
    const user = requireUser(c);
    const classId = c.req.param('classId');
    if (!(await teacherOwnsClass(c.env.DB, user.id, classId))) return fail(c, 404, 'Class not found.');
    const result = await run(c.env.DB, 'DELETE FROM class_members WHERE class_id = ? AND student_id = ?', classId, c.req.param('studentId'));
    if (!result.meta.changes) return fail(c, 404, 'Student is not in this class.');
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.get('/students/:studentId', async (c) => {
  try {
    const user = requireUser(c);
    const studentId = c.req.param('studentId');
    if (!(await teacherCanSeeStudent(c.env.DB, user.id, studentId))) return fail(c, 403, 'You can only view students in your own classes.');
    const student = await one<{ id: string; name: string; email: string; class_level: number; board: string; target_chapter_id: string; learning_pref: string; language: string; xp: number; streak: number; last_active: string | null }>(
      c.env.DB,
      'SELECT u.id, u.name, u.email, sp.class_level, sp.board, sp.target_chapter_id, sp.learning_pref, sp.language, sp.xp, sp.streak, sp.last_active FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE u.id = ?',
      studentId,
    );
    if (!student) return fail(c, 404, 'Student not found.');
    const chapterId = student.target_chapter_id || DEMO.chapterId;
    const map = await conceptMap(c.env.DB, studentId, chapterId);
    const gaps = await studentGaps(c.env.DB, studentId);
    const comparison = await comparisonFor(c.env.DB, studentId, chapterId);
    const lessons = await all<{ lesson_id: string; title: string; concept_id: string; completed_at: string }>(
      c.env.DB,
      `SELECT p.lesson_id, l.title, p.concept_id, p.completed_at FROM learning_progress p JOIN lessons l ON l.id = p.lesson_id
        WHERE p.student_id = ? AND p.status = 'completed' ORDER BY p.completed_at DESC`,
      studentId,
    );
    const assessments = await all<{ id: string; kind: string; score: number; correct_count: number; question_count: number; completed_at: string }>(
      c.env.DB,
      "SELECT id, kind, score, correct_count, question_count, completed_at FROM assessments WHERE student_id = ? AND status = 'completed' ORDER BY completed_at DESC LIMIT 10",
      studentId,
    );
    const recentMistakes = await all<{ prompt: string; concept_id: string; misconception: string | null; created_at: string }>(
      c.env.DB,
      `SELECT q.prompt, i.concept_id, i.misconception, i.created_at FROM assessment_items i
         JOIN assessments a ON a.id = i.assessment_id JOIN questions q ON q.id = i.question_id
        WHERE a.student_id = ? AND a.status = 'completed' AND i.is_correct = 0
        ORDER BY i.created_at DESC LIMIT 8`,
      studentId,
    );
    return c.json({
      student: { ...student, chapterId },
      map,
      gaps,
      comparison,
      lessons: lessons.map((l) => ({ ...l, conceptName: CONCEPT_BY_ID[l.concept_id]?.name ?? l.concept_id })),
      assessments,
      recentMistakes: recentMistakes.map((m) => ({ ...m, conceptName: CONCEPT_BY_ID[m.concept_id]?.name ?? m.concept_id })),
    });
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.post('/assignments', async (c) => {
  try {
    const user = requireUser(c);
    const payload = await body<Record<string, unknown>>(c);
    if (!payload) return fail(c, 400, 'Invalid request body');
    const classId = str(payload.classId, 40);
    if (!(await teacherOwnsClass(c.env.DB, user.id, classId))) return fail(c, 404, 'Class not found.');
    const title = str(payload.title, 120);
    if (title.length < 3) return fail(c, 422, 'Give the assignment a title.');
    const kind = str(payload.kind, 20) === 'assessment' ? 'assessment' : 'lesson';
    const conceptId = str(payload.conceptId, 40) || null;
    if (conceptId && !CONCEPT_BY_ID[conceptId]) return fail(c, 422, 'Unknown concept.');
    const chapterId = conceptId ? CONCEPT_BY_ID[conceptId].chapterId : str(payload.chapterId, 40) || DEMO.chapterId;
    if (!CHAPTER_BY_ID[chapterId]) return fail(c, 422, 'Unknown chapter.');
    const dueDate = str(payload.dueDate, 10) || null;
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return fail(c, 422, 'Due date must be a date.');
    const assignmentId = id('asg');
    await run(
      c.env.DB,
      'INSERT INTO assignments (id, class_id, teacher_id, title, kind, concept_id, chapter_id, instructions, due_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      assignmentId, classId, user.id, title, kind, conceptId, chapterId, str(payload.instructions, 500) || null, dueDate, nowIso(),
    );
    return c.json({ ok: true, assignmentId }, 201);
  } catch (error) {
    return clientError(c, error);
  }
});

// -------------------------- learning check-ins -------------------------------

// Class-level counts only: students are never named here, so a check-in about
// fear of asking can be honest without becoming a public admission.
teacher.get('/checkins', async (c) => {
  try {
    const user = requireUser(c);
    const db = c.env.DB;
    const classes = await all<{ id: string; name: string; class_level: number }>(
      db,
      'SELECT id, name, class_level FROM classes WHERE teacher_id = ? ORDER BY class_level DESC, created_at DESC',
      user.id,
    );
    const result = [];
    for (const cls of classes) {
      const members = await all<{ student_id: string }>(db, 'SELECT student_id FROM class_members WHERE class_id = ?', cls.id);
      const memberIds = new Set(members.map((m) => m.student_id));
      const rows = memberIds.size
        ? await all<{ student_id: string; challenges: string; biggest: string | null; note: string | null; created_at: string }>(
            db,
            `SELECT student_id, challenges, biggest, note, created_at FROM student_checkins
              WHERE student_id IN (${[...memberIds].map(() => '?').join(',')}) ORDER BY created_at DESC`,
            ...memberIds,
          )
        : [];
      const latest = new Map<string, { challenges: string[]; biggest: string | null; note: string | null; createdAt: string }>();
      for (const row of rows) {
        if (latest.has(row.student_id)) continue;
        let challenges: string[] = [];
        try {
          const parsed = JSON.parse(row.challenges);
          if (Array.isArray(parsed)) challenges = parsed.filter(isChallengeId);
        } catch {
          challenges = [];
        }
        latest.set(row.student_id, { challenges, biggest: row.biggest, note: row.note, createdAt: row.created_at });
      }
      const counts = LEARNING_CHALLENGES.map((challenge) => ({
        challengeId: challenge.id,
        count: [...latest.values()].filter((entry) => entry.challenges.includes(challenge.id)).length,
        biggest: [...latest.values()].filter((entry) => entry.biggest === challenge.id).length,
      })).sort((a, b) => b.count - a.count || b.biggest - a.biggest);
      result.push({
        classId: cls.id,
        className: cls.name,
        classLevel: cls.class_level,
        totalStudents: memberIds.size,
        responded: latest.size,
        counts,
        // Anonymous themes only: the class reads the pattern, not who said it.
        notes: [...new Set([...latest.values()].map((entry) => entry.note).filter((note): note is string => Boolean(note)))].slice(0, 4),
      });
    }
    return c.json({ classes: result });
  } catch (error) {
    return clientError(c, error);
  }
});

teacher.delete('/assignments/:assignmentId', async (c) => {
  try {
    const user = requireUser(c);
    const assignment = await one<{ id: string }>(c.env.DB, 'SELECT id FROM assignments WHERE id = ? AND teacher_id = ?', c.req.param('assignmentId'), user.id);
    if (!assignment) return fail(c, 404, 'Assignment not found.');
    await run(c.env.DB, 'DELETE FROM assignments WHERE id = ?', assignment.id);
    return c.json({ ok: true });
  } catch (error) {
    return clientError(c, error);
  }
});

export default teacher;
