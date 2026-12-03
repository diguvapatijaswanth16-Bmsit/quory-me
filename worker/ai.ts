import { CONCEPT_BY_ID, CONCEPTS, QUESTIONS } from './curriculum.ts';
import type { AnswerSpec, LessonBody, MisconceptionRule } from '../shared/types.ts';
import { isLanguage, replyLanguage, type LanguageCode } from './languages.ts';
import { CONCEPT_TEXT, TUTOR_PACKS, type IndianLanguage } from './tutor-i18n.ts';
import { canonicalAnswer, checkAnswer, expressionsEquivalent, parseNumericInput, sameWrongAnswer } from './answer-check.ts';
import { isNewQuestionRequest, looksLikeStudentAnswer, solveMathProblem, type SolvedProblem } from './math-solver.ts';

// ---------------------------------------------------------------------------
// AI tutor. The LLM is called only from the Worker with a server-side key and
// is used for explanation and phrasing — never to decide a diagnosis. Without
// a key (or if the provider fails) a deterministic pedagogical tutor answers
// from the same curriculum content, so the product stays usable in every
// supported language.
//
// The built-in tutor solves arithmetic and linear equations exactly (see
// worker/math-solver.ts) and checks a student's answer against the question the
// tutor last asked, so asking the tutor gives correct answers, not a topic echo.
//
// Reply language rule: the language the student just typed wins; otherwise the
// language saved in their profile is used. The resolved language is returned so
// the UI can show it.
// ---------------------------------------------------------------------------

export interface TutorContext {
  studentName: string;
  classLevel: number;
  language: string;
  learningPref: string;
  focusConceptId: string | null;
  openGaps: { conceptId: string; name: string; confidence: number }[];
  recentMistakes: string[];
}

export interface TutorReply {
  reply: string;
  source: 'llm' | 'local';
  conceptId: string;
  language: LanguageCode;
  suggestions: string[];
  note: string | null;
}

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  te: 'Telugu',
  ta: 'Tamil',
};

function lessonFor(conceptId: string): LessonBody | null {
  const concept = CONCEPT_BY_ID[conceptId];
  return concept ? concept.lesson.body : null;
}

function resolveConcept(message: string, ctx: TutorContext, language: LanguageCode = 'en'): string {
  if (ctx.focusConceptId && CONCEPT_BY_ID[ctx.focusConceptId]) return ctx.focusConceptId;
  const text = message.toLowerCase();
  let best: { id: string; score: number } | null = null;
  for (const concept of CONCEPTS) {
    let score = 0;
    const words = concept.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
    score += words.filter((w) => text.includes(w)).length;
    if (text.includes(concept.name.toLowerCase())) score += 3;
    // A student writing in Hindi/Kannada/Telugu/Tamil names the topic in that
    // language, so match the translated concept name too.
    if (language !== 'en') {
      const localized = CONCEPT_TEXT[language as IndianLanguage][concept.id];
      if (localized) {
        if (text.includes(localized.name.toLowerCase())) score += 4;
        score += localized.name
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .filter((w) => text.includes(w)).length;
      }
    }
    for (const q of QUESTIONS.filter((q) => q.conceptId === concept.id)) {
      if (q.prompt.length > 12 && text.includes(q.prompt.slice(0, 12).toLowerCase())) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) best = { id: concept.id, score };
  }
  if (best) return best.id;
  if (ctx.openGaps.length) return ctx.openGaps[0].conceptId;
  return 'c_lin';
}

type Intent = 'simpler' | 'hint' | 'practice' | 'example' | 'answer' | 'explain';

function detectIntent(message: string): Intent {
  const text = message.toLowerCase();
  if (/(simpl|easier|simple words|don'?t understand|confus|again)/.test(text)) return 'simpler';
  if (/(hint|stuck|first step|nudge)/.test(text)) return 'hint';
  if (/(practice|another question|more question|quiz|try one)/.test(text)) return 'practice';
  if (/(example|show me one)/.test(text)) return 'example';
  if (/(answer|solution|solve it|final)/.test(text)) return 'answer';
  return 'explain';
}

// ----------------------- question and answer awareness -----------------------

type TutorHistory = { role: 'user' | 'assistant'; content: string }[];

interface PendingQuestion {
  prompt: string;
  answer: string;
  explanation: string;
  conceptId: string;
  spec?: AnswerSpec;
  options?: { id: string; label: string }[];
  misconceptions?: MisconceptionRule[];
}

function normalizePhrase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

  /** The question the tutor asked in the previous message, if it is in the curriculum. */
function findPendingQuestion(history: TutorHistory): PendingQuestion | null {
  const lastAssistant = [...history].reverse().find((message) => message.role === 'assistant');
  if (!lastAssistant) return null;
  const content = lastAssistant.content;
  for (const question of QUESTIONS) {
    if (content.includes(question.prompt)) {
      return {
        prompt: question.prompt,
        answer: canonicalAnswer(question.answerSpec, question.options),
        explanation: question.explanation,
        conceptId: question.conceptId,
        spec: question.answerSpec,
        options: question.options,
        misconceptions: question.misconceptions,
      };
    }
  }
  for (const concept of CONCEPTS) {
    for (const practice of concept.lesson.body.practice) {
      if (content.includes(practice.prompt)) {
        return {
          prompt: practice.prompt,
          answer: practice.answer,
          explanation: practice.explanation,
          conceptId: concept.id,
        };
      }
    }
  }
  return null;
}

/** A curriculum question the student typed or pasted. */
function findAskedQuestion(message: string): PendingQuestion | null {
  const text = normalizePhrase(message);
  if (text.length < 12) return null;
  for (const question of QUESTIONS) {
    const prompt = normalizePhrase(question.prompt);
    if (prompt.length >= 12 && (text.includes(prompt) || prompt.includes(text))) {
      return {
        prompt: question.prompt,
        answer: canonicalAnswer(question.answerSpec, question.options),
        explanation: question.explanation,
        conceptId: question.conceptId,
        spec: question.answerSpec,
        options: question.options,
        misconceptions: question.misconceptions,
      };
    }
  }
  for (const concept of CONCEPTS) {
    for (const practice of concept.lesson.body.practice) {
      const prompt = normalizePhrase(practice.prompt);
      if (prompt.length >= 12 && (text.includes(prompt) || prompt.includes(text))) {
        return {
          prompt: practice.prompt,
          answer: practice.answer,
          explanation: practice.explanation,
          conceptId: concept.id,
        };
      }
    }
  }
  return null;
}

function answerMatches(raw: string, pending: PendingQuestion): boolean {
  if (pending.spec) return checkAnswer(pending.spec, raw).correct;
  const student = parseNumericInput(raw);
  const expected = parseNumericInput(pending.answer);
  if (student && expected) return student.num === expected.num && student.den === expected.den;
  if (expressionsEquivalent(raw, pending.answer)) return true;
  const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, '');
  return normalize(raw) === normalize(pending.answer);
}

  /** True when the message could plausibly be an answer to the question the tutor asked. */
function plausibleAnswer(message: string, pending: PendingQuestion): boolean {
  if (!looksLikeStudentAnswer(message)) return false;
  const text = message.trim().toLowerCase().replace(/\s+/g, '');
  const value = text.replace(/^[a-z]=/, '');
  const bareValue = /^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(value);
  const choice = /^[a-d]$/.test(text);
  if (pending.spec?.type === 'choice') {
    return choice || text === pending.answer.toLowerCase().replace(/\s+/g, '');
  }
  const expressionAllowed = pending.spec?.type === 'expression' || /[a-z]/i.test(pending.answer);
  if (expressionAllowed) return bareValue || /[a-z0-9]/i.test(value);
  return bareValue || choice;
}

function matchedMisconception(pending: PendingQuestion, raw: string): string | null {
  for (const rule of pending.misconceptions ?? []) {
    if (sameWrongAnswer(raw, rule.answer)) return rule.misconception;
  }
  return null;
}

function nextPractice(conceptId: string, excludePrompt: string): string | null {
  const concept = CONCEPT_BY_ID[conceptId];
  if (!concept) return null;
  const next = concept.lesson.body.practice.find((practice) => practice.prompt !== excludePrompt);
  return next ? next.prompt : null;
}

function gapFor(conceptId: string, ctx: TutorContext) {
  return ctx.openGaps.find((gap) => gap.conceptId === conceptId) ?? null;
}

// --------------------------- English tutor replies ---------------------------

function englishCheckReply(pending: PendingQuestion, message: string, ctx: TutorContext): TutorReply {
  const first = ctx.studentName.split(' ')[0];
  const correct = answerMatches(message, pending);
  const solution = solveMathProblem(pending.prompt);
  const slip = correct ? null : matchedMisconception(pending, message);
  const concept = CONCEPT_BY_ID[pending.conceptId];
  const lesson = concept?.lesson.body;
  const gap = gapFor(pending.conceptId, ctx);
  const lines: string[] = [];

  if (correct) {
    lines.push(`✅ Correct, ${first} — ${pending.answer} is right.`);
    lines.push('');
    lines.push(pending.explanation);
    if (solution?.check) lines.push('', `Check: ${solution.check}`);
  } else {
    lines.push(`❌ Not quite, ${first}. The correct answer is ${pending.answer}.`);
    if (slip) lines.push('', `This is a common slip: ${slip}`);
    lines.push('', 'Here is the correct working:');
    if (solution) {
      lines.push('', ...solution.steps, '', `Answer: ${solution.answer}`);
    } else {
      lines.push('', pending.prompt, `Answer: ${pending.answer}`);
    }
    lines.push('', pending.explanation);
  }

  if (lesson) lines.push('', `Remember: ${lesson.pitfalls[0]}`);
  if (gap) {
    lines.push(
      '',
      `Your assessment evidence points at this foundation (confidence ${Math.round(gap.confidence * 100)}%), so slow working like this is exactly what moves it up.`,
    );
  }
  const next = nextPractice(pending.conceptId, pending.prompt);
  if (next) lines.push('', `Next practice question: ${next}`);

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId: pending.conceptId,
    language: 'en',
    suggestions: ['Explain this more simply', 'Give me a hint', 'Give me a practice question', 'Show a worked example'],
    note: null,
  };
}

function englishSolvedReply(solved: SolvedProblem, ctx: TutorContext): TutorReply {
  const first = ctx.studentName.split(' ')[0];
  const conceptId = solved.conceptId ?? resolveConcept(solved.input, ctx);
  const concept = CONCEPT_BY_ID[conceptId];
  const lesson = concept?.lesson.body;
  const gap = solved.conceptId ? gapFor(conceptId, ctx) : null;
  const lines: string[] = [`Here is the full working, ${first}.`, '', ...solved.steps, '', `Answer: ${solved.answer}`];

  if (solved.check) lines.push('', `Check: ${solved.check}`);

  if (concept && lesson && solved.conceptId) {
    lines.push('', `Why it works — ${concept.name}: ${lesson.bigIdea}`);
    const practice = lesson.practice.find((item) => !solved.input.includes(normalizePhrase(item.prompt)));
    if (practice) lines.push('', `Try one yourself: ${practice.prompt}`);
  } else {
    lines.push('', 'Order of operations: brackets first, then × and ÷ left to right, then + and −.');
  }
  if (gap) {
    lines.push(
      '',
      `This is one of the foundations your assessment flagged (confidence ${Math.round(gap.confidence * 100)}%), so working it slowly now is the right move.`,
    );
  }

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId,
    language: 'en',
    suggestions: ['Give me a practice question', 'Explain this more simply', 'Show a worked example'],
    note: null,
  };
}

function englishQuestionReply(pending: PendingQuestion, ctx: TutorContext): TutorReply {
  const first = ctx.studentName.split(' ')[0];
  const solution = solveMathProblem(pending.prompt);
  const concept = CONCEPT_BY_ID[pending.conceptId];
  const lesson = concept?.lesson.body;
  const lines: string[] = [`${first}, here is that question worked out.`, '', pending.prompt, ''];

  if (solution) lines.push(...solution.steps, '', `Answer: ${solution.answer}`);
  else lines.push(`Answer: ${pending.answer}`);
  if (solution?.check) lines.push('', `Check: ${solution.check}`);
  lines.push('', pending.explanation);
  if (lesson) lines.push('', `Rule to remember: ${lesson.bigIdea}`);
  const next = nextPractice(pending.conceptId, pending.prompt);
  if (next) lines.push('', `Now try this one on your own: ${next}`);

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId: pending.conceptId,
    language: 'en',
    suggestions: ['Give me a hint', 'Give me a practice question', 'Explain this more simply'],
    note: null,
  };
}

// --------------------------- Localised tutor replies -------------------------

function localizedCheckReply(
  pending: PendingQuestion,
  message: string,
  ctx: TutorContext,
  language: IndianLanguage,
): TutorReply {
  const pack = TUTOR_PACKS[language];
  const text = CONCEPT_TEXT[language][pending.conceptId];
  const correct = answerMatches(message, pending);
  const solution = solveMathProblem(pending.prompt);
  const lines: string[] = [];

  if (correct) {
    lines.push(pack.correctVerdict, '', `${pack.answerLabel} ${pending.answer}`);
  } else {
    lines.push(pack.wrongVerdict, '', pack.solutionIntro);
    if (solution) {
      lines.push('', ...solution.steps, '', `${pack.answerLabel} ${solution.answer}`);
    } else {
      lines.push('', pending.prompt, `${pack.answerLabel} ${pending.answer}`);
    }
  }
  if (solution?.check) lines.push('', `${pack.checkLabel} ${solution.check}`);
  if (text) lines.push('', `${pack.ideaLabel} ${text.idea}`);
  const next = nextPractice(pending.conceptId, pending.prompt);
  if (next) lines.push('', `${pack.tryQuestion}`, next);

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId: pending.conceptId,
    language,
    suggestions: [...pack.suggestions],
    note: pack.localNote,
  };
}

function localizedSolvedReply(solved: SolvedProblem, ctx: TutorContext, language: IndianLanguage): TutorReply {
  const pack = TUTOR_PACKS[language];
  const conceptId = solved.conceptId ?? resolveConcept(solved.input, ctx, language);
  const text = CONCEPT_TEXT[language][conceptId];
  const lines: string[] = [pack.solveOpen, '', ...solved.steps, '', `${pack.answerLabel} ${solved.answer}`];
  if (solved.check) lines.push(`${pack.checkLabel} ${solved.check}`);
  if (text) lines.push('', `${pack.ideaLabel} ${text.idea}`);
  const next = nextPractice(conceptId, solved.input);
  if (next) lines.push('', next);

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId,
    language,
    suggestions: [...pack.suggestions],
    note: pack.localNote,
  };
}

function localizedQuestionReply(
  pending: PendingQuestion,
  ctx: TutorContext,
  language: IndianLanguage,
): TutorReply {
  const pack = TUTOR_PACKS[language];
  const text = CONCEPT_TEXT[language][pending.conceptId];
  const solution = solveMathProblem(pending.prompt);
  const lines: string[] = [pending.prompt, ''];
  if (solution) lines.push(...solution.steps, '', `${pack.answerLabel} ${solution.answer}`);
  else lines.push(`${pack.answerLabel} ${pending.answer}`);
  if (solution?.check) lines.push(`${pack.checkLabel} ${solution.check}`);
  if (text) lines.push('', `${pack.ideaLabel} ${text.idea}`);
  const next = nextPractice(pending.conceptId, pending.prompt);
  if (next) lines.push('', next);

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId: pending.conceptId,
    language,
    suggestions: [...pack.suggestions],
    note: pack.localNote,
  };
}

/**
 * Built-in tutor for Hindi, Kannada, Telugu and Tamil. Everything the student
 * reads except mathematical notation and curriculum question wording comes from
 * the language pack, so the reply is genuinely in their language.
 */
function localizedTutor(
  message: string,
  ctx: TutorContext,
  language: IndianLanguage,
  history: TutorHistory = [],
): TutorReply {
  const pack = TUTOR_PACKS[language];

  const pending = findPendingQuestion(history);
  if (pending && plausibleAnswer(message, pending) && !isNewQuestionRequest(message)) {
    return localizedCheckReply(pending, message, ctx, language);
  }

  const solved = solveMathProblem(message);
  if (solved) return localizedSolvedReply(solved, ctx, language);

  const asked = findAskedQuestion(message);
  if (asked) return localizedQuestionReply(asked, ctx, language);

  const conceptId = resolveConcept(message, ctx, language);
  const concept = CONCEPT_BY_ID[conceptId];
  const text = CONCEPT_TEXT[language][conceptId];
  const intent = detectIntent(message);

  if (!concept || !text) {
    return {
      reply: pack.notFound(ctx.classLevel),
      source: 'local',
      conceptId,
      language,
      suggestions: [...pack.suggestions],
      note: pack.localNote,
    };
  }

  const gap = ctx.openGaps.find((g) => g.conceptId === conceptId);
  const idea = `${pack.ideaLabel} ${text.idea}`;
  const practice = concept.lesson.body.practice[0];
  const lines: string[] = [];

  switch (intent) {
    case 'hint':
      lines.push(pack.hintOpen, '', idea, '', pack.slipHint, '', pack.tryQuestion);
      break;
    case 'practice':
      lines.push(pack.practiceOpen(text.name), '', practice.prompt, '', pack.practiceAsk);
      break;
    case 'answer': {
      const solution = solveMathProblem(practice.prompt);
      lines.push(pack.solutionIntro);
      if (solution) {
        lines.push('', ...solution.steps, '', `${pack.answerLabel} ${solution.answer}`);
        if (solution.check) lines.push(`${pack.checkLabel} ${solution.check}`);
      } else {
        lines.push('', `${pack.answerLabel} ${practice.answer}`);
      }
      lines.push('', idea);
      break;
    }
    case 'simpler':
      lines.push(pack.simplerOpen(text.name), '', idea, '', practice.prompt, '', pack.tryQuestion);
      break;
    default:
      lines.push(text.name, '', idea, '', practice.prompt, '', pack.tryQuestion);
      break;
  }

  if (gap) {
    lines.push('', pack.gapNote(Math.round(gap.confidence * 100)));
  }

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId,
    language,
    suggestions: [...pack.suggestions],
    note: pack.localNote,
  };
}

function localTutor(message: string, ctx: TutorContext, history: TutorHistory = []): TutorReply {
  const language = replyLanguage(message, ctx.language);
  if (language !== 'en') return localizedTutor(message, ctx, language, history);

  const pending = findPendingQuestion(history);
  if (pending && plausibleAnswer(message, pending) && !isNewQuestionRequest(message)) {
    return englishCheckReply(pending, message, ctx);
  }

  const solved = solveMathProblem(message);
  if (solved) return englishSolvedReply(solved, ctx);

  const asked = findAskedQuestion(message);
  if (asked) return englishQuestionReply(asked, ctx);

  const conceptId = resolveConcept(message, ctx);
  const concept = CONCEPT_BY_ID[conceptId];
  const lesson = concept?.lesson.body;
  const intent = detectIntent(message);
  const name = ctx.studentName.split(' ')[0];
  const gap = ctx.openGaps.find((g) => g.conceptId === conceptId);

  const lines: string[] = [];
  const note: string | null = null;

  if (!lesson) {
    return {
      reply: `I could not find that topic in the Class ${ctx.classLevel} module yet. Try asking a maths question such as "solve 2x + 3 = 9" or "3/4 + 1/2", or ask about linear equations, negative signs in brackets or fractions.`,
      source: 'local',
      conceptId,
      language: 'en',
      suggestions: ['Solve 2x + 3 = 9', 'What is 3/4 + 1/2?', 'Why do minus signs flip in brackets?'],
      note: null,
    };
  }

  const practice = lesson.practice[0];
  const example = lesson.examples[0];

  switch (intent) {
    case 'simpler':
      lines.push(`${name}, let us make ${concept.name.toLowerCase()} as simple as possible.`);
      lines.push('');
      lines.push(`Big idea: ${lesson.bigIdea}`);
      lines.push('');
      lines.push('One small step:');
      lines.push(`1. ${lesson.steps[0]?.detail ?? ''}`);
      lines.push('');
      lines.push(`Try this tiny example: ${example.problem} → ${example.answer}`);
      lines.push('');
      lines.push('What would the first step be if the question were a little different? Tell me and I will check it with you.');
      break;
    case 'hint':
      lines.push(`Here is a hint, not the answer, ${name}.`);
      lines.push('');
      lines.push(`Focus on this move: ${lesson.steps[0]?.title ?? 'the first step'} — ${lesson.steps[0]?.detail ?? ''}`);
      lines.push('');
      lines.push(`A common slip: ${lesson.pitfalls[0] ?? 'rushing the sign changes'}`);
      lines.push('');
      lines.push('Write your next line and I will tell you whether the step is valid.');
      break;
    case 'practice': {
      const question = lesson.practice[Math.floor(Math.random() * lesson.practice.length)] ?? practice;
      lines.push(`Let us practise ${concept.name.toLowerCase()}.`);
      lines.push('');
      lines.push(`Question: ${question.prompt}`);
      lines.push('');
      lines.push('Answer it in the chat and I will check your reasoning step by step.');
      break;
    }
    case 'example':
      lines.push(`Worked example for ${concept.name.toLowerCase()}:`);
      lines.push('');
      lines.push(`Problem: ${example.problem}`);
      example.work.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
      lines.push(`Answer: ${example.answer}`);
      lines.push('');
      lines.push('Which step would you like me to explain more?');
      break;
    case 'answer': {
      const solution = solveMathProblem(practice.prompt);
      lines.push(`Here is the full solution, ${name}.`);
      lines.push('');
      if (solution) {
        lines.push(...solution.steps, '', `Answer: ${solution.answer}`);
        if (solution.check) lines.push('', `Check: ${solution.check}`);
      } else {
        lines.push(`Question: ${practice.prompt}`, `Answer: ${practice.answer}`);
      }
      lines.push('', practice.explanation);
      lines.push('', `Rule to remember: ${lesson.bigIdea}`);
      break;
    }
    default:
      lines.push(`${concept.name} — here is the idea in plain words.`);
      lines.push('');
      lines.push(lesson.bigIdea);
      lines.push('');
      lesson.steps.slice(0, 2).forEach((step, index) => lines.push(`${index + 1}. ${step.title}: ${step.detail}`));
      if (gap) {
        lines.push('');
        lines.push(`Your diagnostic evidence points at this foundation (confidence ${Math.round(gap.confidence * 100)}%), so we are rebuilding it before moving on — that is exactly the right move.`);
      }
      lines.push('');
      lines.push(`Quick check: ${practice.prompt}`);
      break;
  }

  return {
    reply: lines.join('\n'),
    source: 'local',
    conceptId,
    language: 'en',
    suggestions: [
      `Explain ${concept.name.toLowerCase()} more simply`,
      'Give me a hint',
      'Give me a practice question',
      'Show a worked example',
    ],
    note,
  };
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function tutorReply(
  env: { OPENAI_API_KEY?: string; OPENAI_BASE_URL?: string; OPENAI_MODEL?: string },
  ctx: TutorContext,
  history: ChatMessage[],
  message: string,
  image?: string,
): Promise<TutorReply> {
  const language = replyLanguage(message, ctx.language);
  const conceptId = resolveConcept(message, ctx, language);
  const concept = CONCEPT_BY_ID[conceptId];
  const lesson = lessonFor(conceptId);

  if (!env.OPENAI_API_KEY) {
    if (image) {
      // The built-in engine is text-only, so say so instead of guessing at the photo.
      return {
        ...localTutor(message, ctx, history),
        note: 'Photos need the AI provider, which is not configured here. Type the question from the photo and the built-in engine can solve it.',
      };
    }
    return localTutor(message, ctx, history);
  }

  const system = [
    `You are the learning companion inside Quory me, for a Class ${ctx.classLevel} student in India.`,
    `Student first name: ${ctx.studentName.split(' ')[0]}. Preferred explanation style: ${ctx.learningPref}.`,
    `The student's message language and saved preference resolve to ${LANGUAGE_NAMES[language]}. Write the entire reply in ${LANGUAGE_NAMES[language]} (${language}), including any labels, encouragement and questions. Do not answer in English unless the resolved language is English.`,
    'If the student writes in a different language from the one above, mirror the language they used in this message.',
    'Answer maths questions accurately. Work the arithmetic or equation out yourself, show the steps, and state the final answer. Check every calculation before you write it. Never invent a result.',
    'If the student asks you to check their answer, say clearly whether it is right or wrong and show the correct working.',
    'Be Socratic: explain the idea, then ask one guiding question. Teach the method rather than only the final number.',
    'Use short plain-text sentences, at most 220 words. Use simple numbers and everyday Indian examples.',
    'Never call the student weak, slow or a failure. Treat ability as improvable.',
    'You do not diagnose. If the student asks what their weakness is, refer to their assessment evidence and the knowledge-gap map.',
    'Do not give yourself a personal name: refer to yourself as the tutor or learning companion.',
    ctx.openGaps.length
      ? `Known gaps from recorded assessment evidence: ${ctx.openGaps.map((g) => `${g.name} (${Math.round(g.confidence * 100)}% confidence)`).join(', ')}.`
      : 'No confirmed gaps recorded yet.',
    lesson
      ? `Curriculum grounding for the current concept "${concept?.name}": big idea — ${lesson.bigIdea}. Key steps — ${lesson.steps
          .map((s) => s.title)
          .join('; ')}. Known pitfalls — ${lesson.pitfalls.join('; ')}.`
      : 'No curriculum grounding available for this concept.',
    'If the student asks something outside the curriculum, say so briefly and steer back to the current chapter.',
    'A photo of the question may be attached. Read the question from the photo, work it out and check it before answering. If the photo is unclear or is not a maths question, say what you can see and ask the student to type it.',
  ].join('\n');

  const messages = [
    { role: 'system', content: system },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
    {
      role: 'user',
      content: image
        ? [
            { type: 'text', text: message },
            { type: 'image_url', image_url: { url: image } },
          ]
        : message,
    },
  ];

  try {
    const base = (env.OPENAI_BASE_URL ?? 'https://freebuff.com/api/v1/paid').replace(/\/$/, '');
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL ?? 'gpt-4o-mini',
        messages,
        temperature: 0.3,
        max_tokens: 500,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`provider status ${response.status}`);
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('empty completion');
    return {
      reply: text,
      source: 'llm',
      conceptId,
      language,
      suggestions: ['Explain more simply', 'Give me a hint', 'Give me a practice question'],
      note: null,
    };
  } catch (error) {
    const fallback = localTutor(message, ctx, history);
    return {
      ...fallback,
      note: `The AI provider could not be reached (${(error as Error).message}). The tutor answered from the built-in curriculum engine instead.`,
    };
  }
}

export function isValidLanguage(value: unknown): value is LanguageCode {
  return isLanguage(value);
}
