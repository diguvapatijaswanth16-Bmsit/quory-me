// Shared types used by both the Worker API and the React client.

export type Role = 'student' | 'teacher' | 'parent';

export type AnswerSpec =
  | { type: 'numeric'; value: number; tolerance?: number }
  | { type: 'fraction'; num: number; den: number }
  | { type: 'expression'; value: string }
  | { type: 'choice'; correctId: string };

export interface MisconceptionRule {
  answer: string;
  misconception: string;
  conceptId: string;
  explanation: string;
}

export type MasteryStatus = 'strong' | 'practice' | 'gap' | 'unassessed';

export interface ConceptEvidence {
  conceptId: string;
  name: string;
  stage: 'foundation' | 'bridge' | 'current' | 'advanced';
  classLevel: number;
  chapterId: string;
  attempts: number;
  correct: number;
  distinctQuestions: number;
  accuracy: number | null;
  masteryPercent: number | null;
  status: MasteryStatus;
  confidence: number;
}

export interface MapNode extends ConceptEvidence {
  summary: string;
  prerequisiteIds: string[];
  gapId: string | null;
  gapConfidence: number | null;
  lessonId: string | null;
}

export interface KnowledgeMap {
  chapterId: string;
  chapterName: string;
  nodes: MapNode[];
  edges: { from: string; to: string }[];
  summary: { strong: number; practice: number; gap: number; unassessed: number };
}

export interface DiagnosticItemView {
  seq: number;
  questionId: string;
  prompt: string;
  help: string | null;
  answer: string;
  correctAnswer: string;
  isCorrect: boolean;
  conceptId: string;
  conceptName: string;
  probedConceptId: string | null;
  probedConceptName: string | null;
  explanation: string;
  misconception: string | null;
  misconceptionConceptId: string | null;
  recommendation: { conceptId: string; conceptName: string; lessonId: string; lessonTitle: string } | null;
}

export interface GapView {
  conceptId: string;
  conceptName: string;
  stage: string;
  confidence: number;
  evidenceCount: number;
  status: 'open' | 'resolved';
  reason: string;
  lessonId: string | null;
  lessonTitle: string | null;
  prerequisiteChain: string[];
}

export interface AssessmentResult {
  assessmentId: string;
  kind: 'diagnostic' | 'reassessment';
  chapterName: string;
  score: number;
  correctCount: number;
  questionCount: number;
  items: DiagnosticItemView[];
  gaps: GapView[];
  conceptScores: { conceptId: string; name: string; correct: number; attempts: number; masteryPercent: number | null; status: MasteryStatus }[];
  probingNote: string | null;
}

export interface ComparisonResult {
  initial: { assessmentId: string; score: number; date: string; correct: number; total: number } | null;
  latest: { assessmentId: string; score: number; date: string; correct: number; total: number } | null;
  improvementPoints: number | null;
  mastered: { conceptId: string; name: string; from: number | null; to: number | null }[];
  needsPractice: { conceptId: string; name: string; to: number | null }[];
  note: string;
}

export interface LessonBody {
  intro: string;
  bigIdea: string;
  steps: { title: string; detail: string }[];
  examples: { problem: string; work: string[]; answer: string }[];
  pitfalls: string[];
  practice: { prompt: string; answer: string; explanation: string }[];
}

export interface StudentDashboard {
  profile: {
    id: string;
    name: string;
    classLevel: number;
    board: string;
    school: string | null;
    linkCode: string;
    learningPref: string;
    language: string;
    xp: number;
    level: number;
    xpIntoLevel: number;
    xpForNextLevel: number;
    streak: number;
    isDemo: boolean;
  };
  chapter: { id: string; name: string; subject: string; description: string };
  summary: {
    strong: number;
    practice: number;
    gap: number;
    unassessed: number;
    diagnosedConcepts: number;
    totalConcepts: number;
    latestScore: number | null;
    initialScore: number | null;
  };
  focus: { conceptId: string; name: string; confidence: number; reason: string; lessonId: string | null }[];
  recentAssessments: { id: string; kind: string; score: number; total: number; date: string }[];
  completedLessons: { lessonId: string; title: string; conceptName: string; completedAt: string }[];
  timetableToday: { id: string; label: string; startMin: number; endMin: number; kind: string }[];
  nextRevision: { conceptId: string; conceptName: string; slots: { day: string; startMin: number; endMin: number }[] } | null;
  achievements: { key: string; title: string; description: string; earnedAt: string | null }[];
  weeklyGoal: { target: number; done: number };
}
