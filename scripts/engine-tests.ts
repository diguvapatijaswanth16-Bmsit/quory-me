// Deterministic engine checks. Run with `node scripts/engine-tests.ts`.
// These cover the parts that must never depend on an LLM: answer validation,
// misconception mapping, adaptive probing and evidence thresholds.

import { checkAnswer, correctAnswerInput, expressionsEquivalent, sameWrongAnswer } from '../worker/answer-check.ts';
import { analysePlan, nextQuestion, recordAnswer, startPlan } from '../worker/diagnostic.ts';
import { computeMastery } from '../worker/mastery.ts';
import { CHAPTER_BY_ID, CHAPTERS, CONCEPTS, CONCEPT_BY_ID, QUESTIONS, defaultChapterForClass } from '../worker/curriculum.ts';
import { detectLanguage, replyLanguage } from '../worker/languages.ts';
import { CONCEPT_TEXT, TUTOR_PACKS } from '../worker/tutor-i18n.ts';
import { tutorReply } from '../worker/ai.ts';
import { isNewQuestionRequest, looksLikeStudentAnswer, solveMathProblem } from '../worker/math-solver.ts';

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean) {
  if (condition) {
    passed++;
  } else {
    failures.push(name);
  }
}

// ---- answer validation ----
check('fraction 3/4 accepted', checkAnswer({ type: 'fraction', num: 3, den: 4 }, '3/4').correct);
check('equivalent fraction 6/8 accepted', checkAnswer({ type: 'fraction', num: 3, den: 4 }, '6/8').correct);
check('decimal 0.75 accepted for 3/4', checkAnswer({ type: 'fraction', num: 3, den: 4 }, '0.75').correct);
check('wrong fraction rejected', !checkAnswer({ type: 'fraction', num: 3, den: 4 }, '2/5').correct);
check('negative fraction accepted', checkAnswer({ type: 'fraction', num: -1, den: 4 }, '-1/4').correct);
check('x = 7 accepted as numeric', checkAnswer({ type: 'numeric', value: 7 }, 'x = 7').correct);
check('numeric tolerance for decimals', checkAnswer({ type: 'numeric', value: 0.35 }, '0.350').correct);
check('empty answer rejected', !checkAnswer({ type: 'numeric', value: 5 }, '   ').correct);
check('garbage answer rejected', !checkAnswer({ type: 'numeric', value: 5 }, 'banana').correct);
check('choice by id accepted', checkAnswer({ type: 'choice', correctId: 'b' }, 'b').correct);
check('choice submit value is the option id', correctAnswerInput({ type: 'choice', correctId: 'b' }) === 'b');

// ---- algebraic equivalence ----
check('commutative expression equal', expressionsEquivalent('12+3x', '3x+12'));
check('unexpanded bracket differs', !expressionsEquivalent('3(x+4)', '3x+4'));
check('negative distribution correct', expressionsEquivalent('-3(2x-4)', '-6x+12'));
check('negative distribution wrong differs', !expressionsEquivalent('-3(2x-4)', '-6x-12'));
check('implicit multiplication parsed', expressionsEquivalent('2(3x-5)', '6x-10'));

// ---- misconception mapping ----
check('misconception match', sameWrongAnswer('11/3', '11/3'));
check('misconception numeric match', sameWrongAnswer('3.67', '11/3'));
check('misconception expression match', sameWrongAnswer('7x^2', '7x^2'));
check('misconception non-match', !sameWrongAnswer('7x', '7x^2'));

// ---- mastery thresholds ----
check('zero evidence is unassessed', computeMastery({ attempts: 0, correct: 0, distinctQuestions: 0 }).status === 'unassessed');
check('single correct answer is not strong', computeMastery({ attempts: 1, correct: 1, distinctQuestions: 1 }).status === 'practice');
check('two correct answers can be strong', computeMastery({ attempts: 2, correct: 2, distinctQuestions: 2 }).status === 'strong');
check('single correct answer has no mastery percent', computeMastery({ attempts: 1, correct: 1, distinctQuestions: 1 }).masteryPercent === null);

// ---- adaptive diagnostic flow (the hackathon demo scenario) ----
function answerAll(plan: ReturnType<typeof startPlan>, answerFor: (questionId: string, conceptId: string) => string) {
  const trace: { questionId: string; conceptId: string; reason: string; probedConceptId: string | null }[] = [];
  for (;;) {
    const served = nextQuestion(plan);
    if (!served) break;
    trace.push({
      questionId: served.question.id,
      conceptId: served.question.conceptId,
      reason: served.reason,
      probedConceptId: served.probedConceptId,
    });
    recordAnswer(plan, served.question, answerFor(served.question.id, served.question.conceptId), served.probedConceptId);
  }
  return trace;
}

function correctFor(questionId: string): string {
  const question = QUESTIONS.find((q) => q.id === questionId)!;
  return correctAnswerInput(question.answerSpec);
}

const correctPlan = startPlan('ch_linear', 'diagnostic');
const correctTrace = answerAll(correctPlan, (qid) => correctFor(qid));
const correctAnalysis = analysePlan(correctPlan);
check('diagnostic starts with a linear equations question', correctTrace[0]?.conceptId === 'c_lin');
check('all-correct attempt finds no gaps', correctAnalysis.gaps.length === 0);
check('all-correct core score is 100', correctAnalysis.score === 100);
check('all-correct attempt asks no probe', correctTrace.every((t) => t.reason === 'core'));
check('engine terminates within question budget', correctTrace.length <= correctPlan.maxQuestions);
check('core coverage includes advanced concepts', correctTrace.some((t) => t.conceptId === 'c_word'));

const demoPlan = startPlan('ch_linear', 'diagnostic');
const demoAnswers = new Map<string, string>();
const demo = answerAll(demoPlan, (qid, conceptId) => {
  if (qid === 'q_lin_1') return '11/3';
  const question = QUESTIONS.find((q) => q.id === qid)!;
  if (conceptId === 'c_negsign') return question.misconceptions?.[0]?.answer ?? '0';
  return correctFor(qid);
});
demoAnswers.set('q_lin_1', '11/3');
const demoAnalysis = analysePlan(demoPlan);
const probe = demo.find((t) => t.reason === 'probe');
check('first mistake triggers a confirmation question', !!probe && probe.probedConceptId === 'c_negsign');
check('confirmed negative-sign gap is diagnosed', demoAnalysis.gaps.some((g) => g.conceptId === 'c_negsign'));
check('confirmed gap has high confidence', (demoAnalysis.gaps.find((g) => g.conceptId === 'c_negsign')?.confidence ?? 0) >= 0.7);
check('diagnosis includes an evidence-backed reason', (demoAnalysis.gaps.find((g) => g.conceptId === 'c_negsign')?.reasons.length ?? 0) > 0);
check('probes are excluded from the core score', demoAnalysis.coreAnswered < demoPlan.answers.length);

const contradictedPlan = startPlan('ch_linear', 'diagnostic');
let first = true;
const contradicted = answerAll(contradictedPlan, (qid) => {
  if (first && qid === 'q_lin_1') {
    first = false;
    return '11/3';
  }
  return correctFor(qid);
});
const contradictedAnalysis = analysePlan(contradictedPlan);
check('confirmation question was asked', contradicted.some((t) => t.reason === 'probe'));
check('correct confirmation avoids a false gap', !contradictedAnalysis.gaps.some((g) => g.conceptId === 'c_negsign'));

const reassessment = startPlan('ch_linear', 'reassessment', {
  excludeQuestionIds: demoPlan.served,
  focusConceptIds: ['c_negsign'],
});
check('reassessment starts with the focus concept', reassessment.queue[0]?.startsWith('q_neg') ?? false);
check('reassessment can still cover the chapter', reassessment.queue.length >= 4);

// ---- curriculum integrity across every class ----
// These guards keep new chapters honest: a question must not point at another
// chapter's concept, a misconception answer must really be wrong, and the
// prerequisite graph must stay acyclic and resolvable.
const conceptIds = new Set(CONCEPTS.map((c) => c.id));
const chapterIds = new Set(CHAPTERS.map((c) => c.id));

check('classes 6, 7 and 8 each have a chapter', [6, 7, 8].every((level) => CHAPTERS.some((c) => c.classLevel === level)));
check('class 6 defaults to the fractions and decimals chapter', defaultChapterForClass(6) === 'ch_fracdec');
check('class 7 defaults to the simple equations chapter', defaultChapterForClass(7) === 'ch_simple_eq');
check('class 8 defaults to the linear equations chapter', defaultChapterForClass(8) === 'ch_linear');
check('every class default resolves to a real chapter', [6, 7, 8].every((level) => chapterIds.has(defaultChapterForClass(level))));
check('every chapter declares a goal concept inside itself', CHAPTERS.every((ch) => !!ch.goalConceptId && CONCEPT_BY_ID[ch.goalConceptId]?.chapterId === ch.id));
check('every prerequisite points at a real concept', CONCEPTS.every((c) => c.prerequisites.every((p) => conceptIds.has(p))));
check('no concept is its own prerequisite', CONCEPTS.every((c) => !c.prerequisites.includes(c.id)));
check('prerequisites cross chapter boundaries', CONCEPTS.some((c) => c.prerequisites.some((p) => CONCEPT_BY_ID[p]?.chapterId !== c.chapterId)));

const graphState = new Map<string, 0 | 1 | 2>();
let hasCycle = false;
const visit = (conceptId: string) => {
  if (graphState.get(conceptId) === 1) hasCycle = true;
  if (graphState.get(conceptId) === 2) return;
  graphState.set(conceptId, 1);
  for (const prerequisite of CONCEPT_BY_ID[conceptId]?.prerequisites ?? []) visit(prerequisite);
  graphState.set(conceptId, 2);
};
for (const concept of CONCEPTS) visit(concept.id);
check('prerequisite graph has no cycles', !hasCycle);

check(
  'every concept has a complete lesson',
  CONCEPTS.every(
    (c) => c.lesson.body.steps.length > 0 && c.lesson.body.examples.length > 0 && c.lesson.body.practice.length > 0 && c.lesson.body.bigIdea.length > 0,
  ),
);
check('every concept has at least two validated questions', CONCEPTS.every((c) => QUESTIONS.filter((q) => q.conceptId === c.id).length >= 2));
check('every question is attached to its own chapter', QUESTIONS.every((q) => CONCEPT_BY_ID[q.conceptId]?.chapterId === q.chapterId));
check('every canonical answer is accepted by the checker', QUESTIONS.every((q) => checkAnswer(q.answerSpec, correctAnswerInput(q.answerSpec)).correct));
check(
  'every misconception answer is genuinely wrong',
  QUESTIONS.every((q) => (q.misconceptions ?? []).every((rule) => !checkAnswer(q.answerSpec, rule.answer).correct)),
);
check(
  'every misconception rule names a real concept',
  QUESTIONS.every((q) => (q.misconceptions ?? []).every((rule) => conceptIds.has(rule.conceptId))),
);

// ---- each chapter must produce a usable, evidence-based diagnostic ----
for (const chapter of CHAPTERS) {
  const plan = startPlan(chapter.id, 'diagnostic');
  const trace = answerAll(plan, (qid) => correctFor(qid));
  const analysis = analysePlan(plan);
  check(`${chapter.name}: opens on its goal concept`, trace[0]?.conceptId === chapter.goalConceptId);
  check(`${chapter.name}: opens with two goal questions`, trace.filter((t) => t.conceptId === chapter.goalConceptId).length >= 2);
  check(`${chapter.name}: all-correct run finds no gaps`, analysis.gaps.length === 0);
  check(`${chapter.name}: all-correct run scores 100`, analysis.score === 100);
  check(`${chapter.name}: diagnostic stays within the question budget`, trace.length <= plan.maxQuestions);
}

for (const chapterId of ['ch_fracdec', 'ch_simple_eq']) {
  const plan = startPlan(chapterId, 'diagnostic');
  const trace = answerAll(plan, (qid) => QUESTIONS.find((q) => q.id === qid)?.misconceptions?.[0]?.answer ?? '0');
  const analysis = analysePlan(plan);
  check(`${chapterId}: wrong answers produce evidence-backed gaps`, analysis.gaps.length > 0 && analysis.gaps.every((g) => g.reasons.length > 0));
  check(`${chapterId}: wrong answers ask a confirmation question`, trace.some((t) => t.reason === 'probe'));
  check(`${chapterId}: probes are excluded from the core score`, analysis.coreAnswered < plan.answers.length);
}

// ---- language handling ----
check('Hindi script is detected', detectLanguage('मुझे संकेत चाहिए') === 'hi');
check('Kannada script is detected', detectLanguage('ನನಗೆ ಸುಳಿವು ಬೇಕು') === 'kn');
check('Telugu script is detected', detectLanguage('నాకు సూచన కావాలి') === 'te');
check('Tamil script is detected', detectLanguage('எனக்கு ஒரு குறிப்பு வேண்டும்') === 'ta');
check('Latin script has no override', detectLanguage('give me a hint') === null);
check('Hinglish in Latin script keeps the saved language', replyLanguage('hint please', 'hi') === 'hi');
check('a Hindi message overrides an English preference', replyLanguage('मुझे संकेत चाहिए', 'en') === 'hi');
check('an unknown preference falls back to English', replyLanguage('hello', 'xx') === 'en');

const languages = ['hi', 'kn', 'te', 'ta'] as const;
check(
  'every concept has a translated name and idea in all four languages',
  languages.every((language) => CONCEPTS.every((concept) => !!CONCEPT_TEXT[language][concept.id]?.name && !!CONCEPT_TEXT[language][concept.id]?.idea)),
);
check(
  'every language pack is complete',
  languages.every((language) => {
    const pack = TUTOR_PACKS[language];
    return pack.suggestions.length === 4 && pack.localNote.length > 0 && pack.notFound(8).length > 0 && pack.gapNote(80).includes('80');
  }),
);

const scriptPatterns = { hi: /[\u0900-\u097F]/, kn: /[\u0C80-\u0CFF]/, te: /[\u0C00-\u0C7F]/, ta: /[\u0B80-\u0BFF]/ } as const;
for (const language of languages) {
  const concept = CONCEPTS.find((c) => c.id === 'c_negsign')!;
  const reply = await tutorReply(
    {},
    {
      studentName: 'Aarav',
      classLevel: 8,
      language,
      learningPref: 'stepwise',
      focusConceptId: 'c_negsign',
      openGaps: [{ conceptId: 'c_negsign', name: concept.name, confidence: 0.8 }],
      recentMistakes: [],
    },
    [],
    'give me a hint',
  );
  check(`${language}: reply is written in the selected language`, scriptPatterns[language].test(reply.reply));
  check(`${language}: reply contains no English template labels`, !/Big idea|Here is a hint|Quick check|Worked example/.test(reply.reply));
  check(`${language}: reply reports its language`, reply.language === language);
  check(`${language}: suggestions are translated`, scriptPatterns[language].test(reply.suggestions.join(' ')));
}

const detected = await tutorReply(
  {},
  {
    studentName: 'Aarav',
    classLevel: 8,
    language: 'hi',
    learningPref: 'stepwise',
    focusConceptId: null,
    openGaps: [],
    recentMistakes: [],
  },
  [],
  'ನನಗೆ ಸುಳಿವು ಬೇಕು',
);
check('a Kannada message gets a Kannada reply even with a Hindi preference', detected.language === 'kn' && scriptPatterns.kn.test(detected.reply));

// ---- tutor maths solving ----
const arithmetic = solveMathProblem('what is 12 + 3 * 4?');
check('tutor solves arithmetic in the right order', arithmetic?.answer === '24');
check('tutor shows working for arithmetic', !!arithmetic && arithmetic.steps.length >= 2);
const fractions = solveMathProblem('what is 3/4 + 1/2?');
check('tutor adds fractions exactly', !!fractions && fractions.answer.startsWith('5/4'));
check('integer arithmetic is not labelled as a fractions concept', solveMathProblem('12 + 3 * 4')?.conceptId === 'c_ops');
const equation = solveMathProblem('solve 2x + 3 = 9');
check('tutor solves a two-step equation', equation?.answer === 'x = 3');
check('tutor checks the equation answer', equation?.check === '2(3) + 3 = 9 ✓');
const brackets = solveMathProblem('solve 2(x + 3) = 14');
check('tutor solves an equation with brackets', brackets?.answer === 'x = 4');
const negative = solveMathProblem('solve 5 - 2x = 11');
check('tutor solves an equation with a negative coefficient', negative?.answer === 'x = -3');
const fractionEquation = solveMathProblem('solve x/5 - 1 = 3');
check('tutor solves an equation with a fraction', fractionEquation?.answer === 'x = 20');
check('tutor ignores non-maths questions', solveMathProblem('why do minus signs flip in brackets') === null);
check('answer detector accepts a number', looksLikeStudentAnswer('4'));
check('answer detector accepts x = 4', looksLikeStudentAnswer('x = 4'));
check('answer detector rejects a sentence', !looksLikeStudentAnswer('can you explain this again'));
check('new-question detector sees solve requests', isNewQuestionRequest('solve 2x + 3 = 9'));

const tutorCtx = {
  studentName: 'Aarav',
  classLevel: 8,
  language: 'en',
  learningPref: 'stepwise',
  focusConceptId: null,
  openGaps: [],
  recentMistakes: [],
};

const solvedReply = await tutorReply({}, tutorCtx, [], 'solve 2x + 3 = 9');
check('tutor reply contains the correct answer', solvedReply.reply.includes('x = 3'));
check('tutor reply shows the working', solvedReply.reply.includes('2x = 6'));
check('tutor reply is reported as local', solvedReply.source === 'local');

const practiceHistory = [
  { role: 'user' as const, content: 'give me a practice question' },
  {
    role: 'assistant' as const,
    content: 'Let us practise linear equations.\n\nQuestion: Solve 2x + 7 = 15.\n\nAnswer it in the chat and I will check your reasoning step by step.',
  },
];
const checkCorrect = await tutorReply({}, tutorCtx, practiceHistory, '4');
check('tutor confirms a correct practice answer', checkCorrect.reply.includes('Correct'));
const checkWrong = await tutorReply({}, tutorCtx, practiceHistory, '5');
check('tutor corrects a wrong practice answer', checkWrong.reply.includes('Not quite') && checkWrong.reply.includes('x = 4'));
check('correcting an answer keeps the practice concept', checkWrong.conceptId === 'c_lin');

const answerRequest = await tutorReply({}, { ...tutorCtx, focusConceptId: 'c_lin' }, [], 'just give me the answer');
check('an answer request returns real worked work', answerRequest.reply.includes('Answer:') && /x = \d+/.test(answerRequest.reply));

const hindiSolved = await tutorReply({}, { ...tutorCtx, language: 'hi' }, [], '2x + 3 = 9 हल करें');
check('Hindi tutor solves the equation', hindiSolved.reply.includes('x = 3') && hindiSolved.reply.includes('उत्तर:'));

console.log(`\n${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  for (const failure of failures) console.log(`  FAIL: ${failure}`);
  throw new Error('Engine checks failed');
}
