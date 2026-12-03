import {
  CHAPTERS,
  CONCEPT_BY_ID,
  QUESTIONS,
  QUESTIONS_BY_CONCEPT,
  chapterConcepts,
  type SeedQuestion,
} from './curriculum.ts';
import { checkAnswer, sameWrongAnswer } from './answer-check.ts';
import { computeMastery, type MasteryOutcome } from './mastery.ts';

// ---------------------------------------------------------------------------
// Adaptive diagnostic engine.
//
// 1. Ask a small core set of chapter questions.
// 2. When an answer is wrong, map the *specific wrong answer* to a concept.
// 3. Ask one confirmation question for that concept (more evidence, never a
//    guess). Confidence rises only when the confirmation also fails.
//
// Everything here is deterministic and evidence-driven; the LLM is never
// consulted to decide a diagnosis.
// ---------------------------------------------------------------------------

export interface PlanAnswer {
  questionId: string;
  conceptId: string;
  probedConceptId: string | null;
  answer: string;
  isCorrect: boolean;
  misconception: string | null;
  misconceptionConceptId: string | null;
}

export interface DiagnosticPlan {
  chapterId: string;
  kind: 'diagnostic' | 'reassessment';
  targetConcepts: string[];
  queue: string[];
  served: string[];
  answers: PlanAnswer[];
  pendingProbe: { conceptId: string; reason: string } | null;
  probes: { conceptId: string; questionId: string }[];
  maxQuestions: number;
  focusConcepts: string[];
}

export interface GapFinding {
  conceptId: string;
  confidence: number;
  evidenceCount: number;
  reasons: string[];
  probe: 'confirmed' | 'contradicted' | 'none';
  directAccuracy: number | null;
}

export interface ConceptTally {
  conceptId: string;
  attempts: number;
  correct: number;
  distinctQuestions: number;
  mastery: MasteryOutcome;
}

export interface PlanAnalysis {
  coreAnswered: number;
  coreCorrect: number;
  score: number;
  totalAnswered: number;
  conceptTallies: ConceptTally[];
  gaps: GapFinding[];
  probeNote: string | null;
}

const MAX_QUESTIONS = 12;

function questionPool(conceptId: string, exclude: Set<string>, preferSimple: boolean): SeedQuestion[] {
  const pool = [...(QUESTIONS_BY_CONCEPT[conceptId] ?? [])];
  pool.sort((a, b) => (preferSimple ? a.difficulty - b.difficulty : 0) || a.id.localeCompare(b.id));
  const fresh = pool.filter((q) => !exclude.has(q.id));
  return fresh.length ? fresh : pool;
}

function pick(conceptId: string, count: number, exclude: Set<string>, preferSimple = false): string[] {
  const pool = questionPool(conceptId, exclude, preferSimple);
  const chosen = pool.slice(0, count).map((q) => q.id);
  chosen.forEach((id) => exclude.add(id));
  return chosen;
}

export interface StartOptions {
  excludeQuestionIds?: string[];
  focusConceptIds?: string[];
}

export function startPlan(
  chapterId: string,
  kind: 'diagnostic' | 'reassessment',
  options: StartOptions = {},
): DiagnosticPlan {
  const exclude = new Set(options.excludeQuestionIds ?? []);
  const concepts = chapterConcepts(chapterId);
  const focus = (options.focusConceptIds ?? []).filter((id) => CONCEPT_BY_ID[id]);

  // Reassessment begins by re-checking the concepts the student was working on,
  // then repeats the comparable core coverage.
  const queue: string[] = [];
  if (kind === 'reassessment') {
    // Two answers per focus concept: one is not enough evidence to close a gap.
    for (const conceptId of focus.slice(0, 3)) {
      queue.push(...pick(conceptId, 2, exclude));
    }
  }

  const primary = concepts.filter((c) => c.stage === 'current' || c.stage === 'advanced');
  const goalId = CHAPTERS.find((ch) => ch.id === chapterId)?.goalConceptId;
  const goal = primary.find((c) => c.id === goalId);
  const ordered = [
    ...(goal ? [goal] : []),
    ...primary.filter((c) => c.id !== goal?.id),
    ...concepts.filter((c) => c.stage !== 'current' && c.stage !== 'advanced'),
  ];
  for (const [index, concept] of ordered.entries()) {
    const desired = index === 0 ? 2 : 1;
    const have = queue.filter((id) => QUESTIONS.find((q) => q.id === id)?.conceptId === concept.id).length;
    if (have >= desired) continue;
    queue.push(...pick(concept.id, desired - have, exclude));
    if (queue.length >= 6) break;
  }

  return {
    chapterId,
    kind,
    targetConcepts: primary.map((c) => c.id),
    queue,
    served: [],
    answers: [],
    pendingProbe: null,
    probes: [],
    maxQuestions: MAX_QUESTIONS,
    focusConcepts: focus,
  };
}

export interface ServedQuestion {
  question: SeedQuestion;
  reason: 'core' | 'probe';
  probedConceptId: string | null;
  total: number;
}

export function nextQuestion(plan: DiagnosticPlan): ServedQuestion | null {
  if (plan.answers.length >= plan.maxQuestions) return null;

  if (plan.pendingProbe) {
    const { conceptId, reason } = plan.pendingProbe;
    const used = new Set(plan.served);
    const pool = questionPool(conceptId, used, true);
    const choice = pool.find((q) => !used.has(q.id));
    if (choice) {
      plan.pendingProbe = null;
      plan.served.push(choice.id);
      plan.probes.push({ conceptId, questionId: choice.id });
      return { question: choice, reason: 'probe', probedConceptId: conceptId, total: plan.answers.length + 1 };
    }
    plan.pendingProbe = null;
  }

  while (plan.queue.length) {
    const id = plan.queue.shift()!;
    if (plan.served.includes(id)) continue;
    const question = QUESTIONS.find((q) => q.id === id);
    if (!question) continue;
    plan.served.push(id);
    return { question, reason: 'core', probedConceptId: null, total: plan.answers.length + 1 };
  }
  return null;
}

export interface AnswerVerdict {
  isCorrect: boolean;
  canonical: string;
  misconception: string | null;
  misconceptionConceptId: string | null;
  implicatedConceptId: string;
  implicatedConceptName: string;
  probeConfirmed: boolean | null;
}

export function recordAnswer(
  plan: DiagnosticPlan,
  question: SeedQuestion,
  rawAnswer: string,
  probedConceptId: string | null,
): AnswerVerdict {
  const outcome = checkAnswer(question.answerSpec, rawAnswer);
  let misconception: string | null = null;
  let misconceptionConceptId: string | null = null;

  if (!outcome.correct) {
    for (const rule of question.misconceptions ?? []) {
      if (sameWrongAnswer(rawAnswer, rule.answer)) {
        misconception = rule.misconception;
        misconceptionConceptId = rule.conceptId;
        break;
      }
    }
  }

  const implicated = misconceptionConceptId ?? question.conceptId;
  const alreadyProbed = plan.probes.some((p) => p.conceptId === implicated);
  const probeForThis = probedConceptId !== null;

  plan.answers.push({
    questionId: question.id,
    conceptId: question.conceptId,
    probedConceptId,
    answer: rawAnswer,
    isCorrect: outcome.correct,
    misconception,
    misconceptionConceptId,
  });

  const budgetLeft = plan.answers.length < plan.maxQuestions - 1;
  if (!outcome.correct && !probeForThis && !alreadyProbed && budgetLeft) {
    const reason =
      misconception ??
      `This answer is incorrect, so we will check the underlying concept once more before recording a gap.`;
    plan.pendingProbe = { conceptId: implicated, reason };
  }

  let probeConfirmed: boolean | null = null;
  if (probeForThis) probeConfirmed = !outcome.correct;

  return {
    isCorrect: outcome.correct,
    canonical: outcome.canonical,
    misconception,
    misconceptionConceptId,
    implicatedConceptId: implicated,
    implicatedConceptName: CONCEPT_BY_ID[implicated]?.name ?? implicated,
    probeConfirmed,
  };
}

const STAGE_ORDER = { foundation: 0, bridge: 1, current: 2, advanced: 3 } as const;

export function analysePlan(plan: DiagnosticPlan): PlanAnalysis {
  const tallies = new Map<string, { attempts: number; correct: number; questions: Set<string> }>();
  const gapMap = new Map<string, { confidence: number; evidence: Set<string>; reasons: string[]; probe: 'none' | 'confirmed' | 'contradicted' }>();

  const ensure = (conceptId: string) => {
    if (!tallies.has(conceptId)) tallies.set(conceptId, { attempts: 0, correct: 0, questions: new Set() });
    return tallies.get(conceptId)!;
  };
  const ensureGap = (conceptId: string) => {
    if (!gapMap.has(conceptId)) gapMap.set(conceptId, { confidence: 0, evidence: new Set(), reasons: [], probe: 'none' });
    return gapMap.get(conceptId)!;
  };

  let coreAnswered = 0;
  let coreCorrect = 0;

  for (const answer of plan.answers) {
    const question = QUESTIONS.find((q) => q.id === answer.questionId);
    const tally = ensure(answer.conceptId);
    tally.attempts += 1;
    tally.questions.add(answer.questionId);
    if (answer.isCorrect) tally.correct += 1;
    if (!answer.probedConceptId) {
      coreAnswered += 1;
      if (answer.isCorrect) coreCorrect += 1;
    }

    if (!answer.isCorrect) {
      const implied = answer.misconceptionConceptId ?? answer.conceptId;
      const gap = ensureGap(implied);
      gap.evidence.add(answer.questionId);
      const isProbeForImplied = answer.probedConceptId === implied;
      const step = gap.evidence.size === 1 ? 0.5 : isProbeForImplied ? 0.3 : 0.15;
      gap.confidence = Math.min(0.95, gap.confidence + step);
      const conceptName = CONCEPT_BY_ID[implied]?.name ?? implied;
      if (answer.misconception) {
        gap.reasons.push(`${answer.misconception} (while answering a ${conceptName} question)`);
      } else {
        gap.reasons.push(`Incorrect answer on a ${conceptName} question with no recognised procedural slip, so the concept itself is uncertain.`);
      }
      if (answer.probedConceptId === implied) gap.probe = 'confirmed';
    }

    if (answer.probedConceptId && answer.isCorrect) {
      const gap = ensureGap(answer.probedConceptId);
      gap.probe = gap.probe === 'confirmed' ? 'confirmed' : 'contradicted';
      gap.confidence = Math.max(0, gap.confidence - 0.3);
      if (!gap.reasons.length) {
        gap.reasons.push('Confirmation question was answered correctly; the earlier error may have been a one-off.');
      }
    }
  }

  // A concept whose own questions were mostly wrong is a gap even without a
  // recognised misconception pattern.
  for (const [conceptId, tally] of tallies) {
    if (tally.attempts >= 2 && tally.correct / tally.attempts < 0.4) {
      const gap = ensureGap(conceptId);
      gap.confidence = Math.max(gap.confidence, 0.7);
      if (!gap.reasons.length) {
        gap.reasons.push(`${tally.attempts - tally.correct} of ${tally.attempts} answers on this concept were incorrect.`);
      }
    }
  }

  const conceptTallies: ConceptTally[] = [...tallies.entries()].map(([conceptId, t]) => ({
    conceptId,
    attempts: t.attempts,
    correct: t.correct,
    distinctQuestions: t.questions.size,
    mastery: computeMastery({ attempts: t.attempts, correct: t.correct, distinctQuestions: t.questions.size }),
  }));

  const gaps: GapFinding[] = [...gapMap.entries()]
    .map(([conceptId, g]) => {
      const tally = tallies.get(conceptId);
      const accuracy = tally && tally.attempts > 0 ? tally.correct / tally.attempts : null;
      return {
        conceptId,
        confidence: Number(Math.min(0.95, Math.max(0, g.confidence)).toFixed(2)),
        evidenceCount: g.evidence.size,
        reasons: g.reasons,
        probe: g.probe,
        directAccuracy: accuracy,
      };
    })
    .filter((g) => g.confidence >= 0.5)
    .sort((a, b) => {
      const sa = STAGE_ORDER[CONCEPT_BY_ID[a.conceptId]?.stage ?? 'current'];
      const sb = STAGE_ORDER[CONCEPT_BY_ID[b.conceptId]?.stage ?? 'current'];
      return sb - a.confidence - (sa - sb) * 0.001;
    });

  const probes = plan.answers.filter((a) => a.probedConceptId);
  const probeNote = probes.length
    ? `${probes.length} confirmation question${probes.length > 1 ? 's were' : ' was'} asked because an answer suggested an underlying gap. ${
        probes.filter((p) => !p.isCorrect).length
      } of them also failed.`
    : null;

  return {
    coreAnswered,
    coreCorrect,
    score: coreAnswered ? Math.round((coreCorrect / coreAnswered) * 100) : 0,
    totalAnswered: plan.answers.length,
    conceptTallies,
    gaps,
    probeNote,
  };
}

export function chapterName(chapterId: string): string {
  return CHAPTERS.find((c) => c.id === chapterId)?.name ?? chapterId;
}
