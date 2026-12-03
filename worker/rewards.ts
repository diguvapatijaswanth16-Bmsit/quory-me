import { all, id, nowIso, one, run } from './db.ts';

// XP, streaks and badges are derived from stored learning events only.

export async function addXp(db: D1Database, studentId: string, amount: number, reason: string, dedupeKey: string): Promise<boolean> {
  const result = await db
    .prepare('INSERT OR IGNORE INTO xp_events (id, student_id, amount, reason, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id('xp'), studentId, amount, reason, dedupeKey, nowIso())
    .run();
  if ((result.meta.changes ?? 0) > 0) {
    await run(db, 'UPDATE student_profiles SET xp = xp + ? WHERE user_id = ?', amount, studentId);
    return true;
  }
  return false;
}

export async function touchStreak(db: D1Database, studentId: string): Promise<number> {
  const profile = await one<{ streak: number; last_active: string | null }>(
    db,
    'SELECT streak, last_active FROM student_profiles WHERE user_id = ?',
    studentId,
  );
  if (!profile) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const last = profile.last_active?.slice(0, 10) ?? null;
  if (last === today) {
    await run(db, 'UPDATE student_profiles SET last_active = ? WHERE user_id = ?', new Date().toISOString(), studentId);
    return profile.streak;
  }
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const streak = last === yesterday ? profile.streak + 1 : 1;
  await run(db, 'UPDATE student_profiles SET streak = ?, last_active = ? WHERE user_id = ?', streak, new Date().toISOString(), studentId);
  return streak;
}

export async function awardAchievements(db: D1Database, studentId: string): Promise<string[]> {
  const earned: string[] = [];
  const grant = async (key: string) => {
    const result = await db
      .prepare('INSERT OR IGNORE INTO achievements (student_id, badge_key, awarded_at) VALUES (?, ?, ?)')
      .bind(studentId, key, nowIso())
      .run();
    if ((result.meta.changes ?? 0) > 0) earned.push(key);
  };

  const assessments = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM assessments WHERE student_id = ? AND status = 'completed'", studentId);
  if ((assessments?.n ?? 0) > 0) await grant('first_diagnostic');

  const lessons = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM learning_progress WHERE student_id = ? AND status = 'completed'", studentId);
  if ((lessons?.n ?? 0) >= 5) await grant('five_lessons');

  const gapLesson = await one<{ n: number }>(
    db,
    `SELECT COUNT(*) AS n FROM learning_progress p
       JOIN learning_gaps g ON g.student_id = p.student_id AND g.concept_id = p.concept_id
      WHERE p.student_id = ? AND p.status = 'completed'`,
    studentId,
  );
  if ((gapLesson?.n ?? 0) > 0) await grant('foundation_rebuilder');

  const scores = await all<{ kind: string; score: number }>(db, "SELECT kind, score FROM assessments WHERE student_id = ? AND status = 'completed'", studentId);
  const diagnostics = scores.filter((s) => s.kind === 'diagnostic');
  const reassessments = scores.filter((s) => s.kind === 'reassessment');
  if (diagnostics.length && reassessments.length) {
    const bestGain = Math.max(...reassessments.map((r) => r.score)) - Math.min(...diagnostics.map((d) => d.score));
    if (bestGain >= 15) await grant('comeback');
  }

  // Streak badges: a day of reading or graded work keeps the flame, and every
  // new length unlocks the next badge on the rail.
  const profile = await one<{ streak: number }>(db, 'SELECT streak FROM student_profiles WHERE user_id = ?', studentId);
  const streak = profile?.streak ?? 0;
  if (streak >= 3) await grant('streak_3');
  if (streak >= 7) await grant('streak_7');
  if (streak >= 14) await grant('streak_14');
  if (streak >= 30) await grant('streak_30');

  const mastered = await one<{ n: number }>(
    db,
    `SELECT COUNT(*) AS n FROM (
       SELECT i.concept_id FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id
        WHERE a.student_id = ? AND a.status = 'completed'
        GROUP BY i.concept_id
       HAVING COUNT(*) >= 2 AND SUM(i.is_correct) >= 2 AND (SUM(i.is_correct) * 1.0 / COUNT(*)) >= 0.75
     )`,
    studentId,
  );
  if ((mastered?.n ?? 0) > 0) await grant('concept_master');

  const answers = await one<{ n: number }>(
    db,
    "SELECT COUNT(*) AS n FROM assessment_items i JOIN assessments a ON a.id = i.assessment_id WHERE a.student_id = ? AND a.status = 'completed'",
    studentId,
  );
  if ((answers?.n ?? 0) >= 100) await grant('practice_100');

  return earned;
}
