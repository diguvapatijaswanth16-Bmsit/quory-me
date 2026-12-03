// XP, levels, streaks and badges. Every reward is derived from recorded
// learning events — nothing is granted just for opening a page.

export const XP_PER_LEVEL = 120;

export function levelFromXp(xp: number): { level: number; into: number; next: number } {
  const safe = Math.max(0, xp);
  return { level: Math.floor(safe / XP_PER_LEVEL) + 1, into: safe % XP_PER_LEVEL, next: XP_PER_LEVEL };
}

export interface BadgeDef {
  key: string;
  title: string;
  description: string;
  icon: string;
}

export const BADGES: BadgeDef[] = [
  { key: 'first_diagnostic', title: 'Gap Detective', description: 'Completed your first diagnostic assessment.', icon: '🔍' },
  { key: 'foundation_rebuilder', title: 'Foundation Rebuilder', description: 'Completed a lesson for a diagnosed knowledge gap.', icon: '🧱' },
  { key: 'comeback', title: 'Measured Comeback', description: 'Improved your assessment score by at least 15 percentage points.', icon: '📈' },
  { key: 'streak_3', title: 'Three-Day Streak', description: 'Learned on three days in a row.', icon: '🔥' },
  { key: 'streak_7', title: 'Seven-Day Flame', description: 'Read or learned on seven days in a row.', icon: '🌟' },
  { key: 'streak_14', title: 'Fortnight Fire', description: 'Read or learned on fourteen days in a row.', icon: '🏅' },
  { key: 'streak_30', title: 'Month of Momentum', description: 'Read or learned on thirty days in a row.', icon: '👑' },
  { key: 'seven_lessons', title: 'Steady Worker', description: 'Completed five lessons.', icon: '📚' },
  { key: 'concept_master', title: 'Concept Master', description: 'Reached demonstrated understanding on a concept with at least two correct answers.', icon: '⭐' },
  { key: 'practice_100', title: 'Hundred Answers', description: 'Answered 100 assessment questions.', icon: '💯' },
];

export const BADGE_BY_KEY = Object.fromEntries(BADGES.map((b) => [b.key, b]));
