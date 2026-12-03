// The learning check-in: the six obstacles students most often report, and the
// teaching adjustment each one points to. Shared by the Worker (validation and
// teacher aggregation) and the React client (form and result copy).

export interface LearningChallenge {
  id: string;
  title: string;
  emoji: string;
  looksLike: string;
  /** What the teacher can change in class when students report this. */
  teachingMove: string;
  /** What the student can do about it on their own. */
  studentTip: string;
}

export const LEARNING_CHALLENGES: LearningChallenge[] = [
  {
    id: 'common_speed',
    title: 'One speed for the whole class',
    emoji: '⏱️',
    looksLike: 'The explanation moves on before you have finished writing, or you finish early and sit waiting.',
    teachingMove: 'Start with a quick “got it / not yet” show of hands, then give one group a slower worked example and the other an extension set.',
    studentTip: 'Say the moment you lose the thread. “Could you show that step once more?” is a maths question, not a confession.',
  },
  {
    id: 'missing_basics',
    title: 'Missing basic concepts',
    emoji: '🧱',
    looksLike: 'New topics feel impossible because fractions, signs or tables from earlier classes never became automatic.',
    teachingMove: 'Open the topic with a five-minute prerequisite check, then teach the bridge lesson for the basics most students missed.',
    studentTip: 'Open the knowledge gap map to see which earlier concept is blocking you, then finish its foundation lesson first.',
  },
  {
    id: 'fear_asking',
    title: 'Fear of asking questions',
    emoji: '🙋',
    looksLike: 'You stay quiet in class even when you are lost, because you worry what classmates will think.',
    teachingMove: 'Collect questions anonymously and answer the common ones with the whole class, so asking becomes normal rather than risky.',
    studentTip: 'Ask me first to rehearse the exact doubt, then bring the same question to your teacher.',
  },
  {
    id: 'language_barrier',
    title: 'Language barrier',
    emoji: '🗣️',
    looksLike: 'The maths makes sense, but the explanation runs in a language you are still learning.',
    teachingMove: 'Pair every key term with a translation and a picture, and let students explain their reasoning in their first language.',
    studentTip: 'Change my reply language to the one you think in. The setting is saved and I answer in it.',
  },
  {
    id: 'individual_attention',
    title: 'Lack of individual attention',
    emoji: '👩‍🏫',
    looksLike: 'The class is large; by the time the teacher reaches your desk, the period is over.',
    teachingMove: 'Group students by the gap they share so one explanation serves several of them, and give each group a named next step.',
    studentTip: 'Put the exact step that confuses you in your check-in note, so your teacher can prepare that answer before class.',
  },
  {
    id: 'revision',
    title: 'Difficulty revising after class',
    emoji: '🔁',
    looksLike: 'It made sense in class, but at home you cannot remember the method or find matching practice.',
    teachingMove: 'Set one short, gap-targeted revision task a day and share the worked example used in class so home practice matches it.',
    studentTip: 'Use the study planner to book two short revision slots for each new concept while it is still fresh.',
  },
];

export const CHALLENGE_BY_ID: Record<string, LearningChallenge> = Object.fromEntries(
  LEARNING_CHALLENGES.map((challenge) => [challenge.id, challenge]),
);

export function isChallengeId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(CHALLENGE_BY_ID[value]);
}

export interface CheckinRecord {
  id: string;
  challenges: string[];
  biggest: string | null;
  note: string | null;
  createdAt: string;
}
