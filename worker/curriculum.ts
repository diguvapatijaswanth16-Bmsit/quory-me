import type { AnswerSpec, LessonBody, MisconceptionRule } from '../shared/types.ts';
import { CHAPTERS_AP10, CONCEPTS_AP10 } from './curriculum-ap10.ts';
import { QUESTIONS_AP10 } from './questions-ap10.ts';

// ---------------------------------------------------------------------------
// Quory me curriculum knowledge base (Mathematics, Classes 6-8)
// Every question is validated deterministically by worker/answer-check.ts.
// Misconception rules map a *specific wrong answer* to the concept it exposes,
// so a diagnosis is always backed by assessment evidence, never by an AI guess.
// ---------------------------------------------------------------------------

export interface SeedSubject {
  id: string;
  name: string;
  colour: string;
}

export interface SeedChapter {
  id: string;
  subjectId: string;
  classLevel: number;
  name: string;
  slug: string;
  description: string;
  position: number;
  /** The concept the diagnostic opens with — the chapter's headline skill. */
  goalConceptId?: string;
}

export interface SeedConcept {
  id: string;
  chapterId: string;
  name: string;
  classLevel: number;
  stage: 'foundation' | 'bridge' | 'current' | 'advanced';
  summary: string;
  position: number;
  prerequisites: string[];
  lesson: { title: string; minutes: number; body: LessonBody };
}

export interface SeedQuestion {
  id: string;
  conceptId: string;
  chapterId: string;
  prompt: string;
  help?: string;
  options?: { id: string; label: string }[];
  answerSpec: AnswerSpec;
  misconceptions?: MisconceptionRule[];
  explanation: string;
  difficulty: number;
  phase?: 'core' | 'probe';
}

export const SUBJECTS: SeedSubject[] = [
  { id: 'sub_math', name: 'Mathematics', colour: '#6d5efc' },
];

export const CHAPTERS: SeedChapter[] = [
  {
    id: 'ch_linear',
    subjectId: 'sub_math',
    classLevel: 8,
    name: 'Linear Equations in One Variable',
    slug: 'linear-equations-one-variable',
    description:
      'Solving equations of the form ax + b = c, including brackets, fractions and variables on both sides.',
    position: 1,
    goalConceptId: 'c_lin',
  },
  {
    id: 'ch_rational',
    subjectId: 'sub_math',
    classLevel: 8,
    name: 'Rational Numbers',
    slug: 'rational-numbers',
    description: 'Working confidently with fractions, negatives and decimals as a single number system.',
    position: 2,
    goalConceptId: 'r_addsub',
  },
  {
    id: 'ch_fracdec',
    subjectId: 'sub_math',
    classLevel: 6,
    name: 'Fractions and Decimals',
    slug: 'fractions-and-decimals',
    description: 'Place value in decimals, fraction of a quantity, and confident multiplication and division with decimals.',
    position: 1,
    goalConceptId: 'fd_decmul',
  },
  {
    id: 'ch_simple_eq',
    subjectId: 'sub_math',
    classLevel: 7,
    name: 'Simple Equations',
    slug: 'simple-equations',
    description: 'Reading an equation as a statement, moving terms across, and solving equations with brackets.',
    position: 1,
    goalConceptId: 'se_solve',
  },
];

const L = (
  intro: string,
  bigIdea: string,
  steps: [string, string][],
  examples: { problem: string; work: string[]; answer: string }[],
  pitfalls: string[],
  practice: { prompt: string; answer: string; explanation: string }[],
): LessonBody => ({
  intro,
  bigIdea,
  steps: steps.map(([title, detail]) => ({ title, detail })),
  examples,
  pitfalls,
  practice,
});

export const CONCEPTS: SeedConcept[] = [
  // ---------------- foundation ----------------
  {
    id: 'c_ops',
    chapterId: 'ch_linear',
    name: 'Basic Operations with Integers',
    classLevel: 6,
    stage: 'foundation',
    summary: 'Adding, subtracting, multiplying and dividing whole numbers and integers accurately.',
    position: 1,
    prerequisites: [],
    lesson: {
      title: 'Getting the four operations right',
      minutes: 7,
      body: L(
        'Every equation you solve is a chain of small arithmetic moves. If one move is wrong, the whole answer is wrong — even when your method is perfect.',
        'Do one operation at a time and keep the sign attached to the number.',
        [
          ['Signs belong to numbers', 'Think of −7 as a number, not as “subtract 7”. Then −7 + 12 means “start at −7 and move 12 to the right”.'],
          ['Minus a negative', 'Subtracting a negative number is the same as adding: 18 − (−6) = 18 + 6 = 24.'],
        ],
        [
          { problem: '−7 + 12', work: ['Start at −7 on the number line.', 'Move 12 steps to the right.'], answer: '5' },
          { problem: '18 − (−6)', work: ['Two minus signs next to each other flip to plus.', '18 + 6'], answer: '24' },
        ],
        ['Do not add the magnitudes and keep the sign blindly: −7 + 12 is not −19.', 'Write each step on its own line so a slip is easy to spot.'],
        [
          { prompt: 'What is −4 + 9?', answer: '5', explanation: 'Move 9 steps right from −4 to reach 5.' },
          { prompt: 'What is 7 − (−3)?', answer: '10', explanation: 'Subtracting −3 is adding 3.' },
        ],
      ),
    },
  },
  {
    id: 'c_neg',
    chapterId: 'ch_linear',
    name: 'Negative Numbers',
    classLevel: 6,
    stage: 'foundation',
    summary: 'Ordering, adding and multiplying negative numbers, including the product of two negatives.',
    position: 2,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Negative numbers are real numbers',
      minutes: 8,
      body: L(
        'Negative numbers sit to the left of zero. The further left, the smaller the number — even though the digit looks bigger.',
        'On the number line, right means greater. Two negatives multiplied or divided give a positive.',
        [
          ['Compare by position', '−4 is to the right of −9, so −4 > −9.'],
          ['Multiplication signs', '(−5) × (−3): two negative factors cancel, so the result is +15.'],
        ],
        [
          { problem: 'Which is greater, −9 or −4?', work: ['−9 is nine steps left of zero.', '−4 is four steps left of zero, so it is further right.'], answer: '−4' },
          { problem: '(−5) × (−3)', work: ['Multiply the magnitudes: 5 × 3 = 15.', 'Two negative signs make the result positive.'], answer: '15' },
        ],
        ['A bigger digit does not mean a bigger negative number.', 'Keep the bracket when you multiply, so the sign stays visible: (−5)(−3).'],
        [
          { prompt: 'What is −8 + 3?', answer: '−5', explanation: 'Move 3 steps right from −8.' },
          { prompt: 'What is (−4) × (−6)?', answer: '24', explanation: 'Two negatives multiply to a positive.' },
        ],
      ),
    },
  },
  {
    id: 'c_frac',
    chapterId: 'ch_linear',
    name: 'Fractions',
    classLevel: 6,
    stage: 'foundation',
    summary: 'Equivalent fractions, simplifying, and adding or multiplying fractions correctly.',
    position: 3,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Fractions: same whole, different pieces',
      minutes: 9,
      body: L(
        'A fraction is a division: 3/4 means three of four equal parts. Every fraction has infinitely many equivalent forms.',
        'You can only add fractions when the pieces are the same size — that is why we use a common denominator.',
        [
          ['Simplify by dividing', 'Divide numerator and denominator by the same number: 6/8 = 3/4.'],
          ['Add with a common denominator', '1/2 + 1/3 = 3/6 + 2/6 = 5/6. Multiply denominators, adjust numerators.'],
          ['Multiply straight across', '2/3 × 3/4 = 6/12 = 1/2.'],
        ],
        [
          { problem: '1/2 + 1/3', work: ['Common denominator 6.', '3/6 + 2/6', 'Add the numerators only.'], answer: '5/6' },
          { problem: '2/3 × 3/4', work: ['Multiply numerators: 2 × 3 = 6.', 'Multiply denominators: 3 × 4 = 12.', 'Simplify 6/12.'], answer: '1/2' },
        ],
        ['Never add denominators: 1/2 + 1/3 is not 2/5.', 'When adding, only the numerators are added.'],
        [
          { prompt: 'Simplify 10/15.', answer: '2/3', explanation: 'Divide both parts by 5.' },
          { prompt: 'What is 1/4 + 1/2?', answer: '3/4', explanation: '1/4 + 2/4 = 3/4.' },
        ],
      ),
    },
  },

  // ---------------- bridge ----------------
  {
    id: 'c_expr',
    chapterId: 'ch_linear',
    name: 'Algebraic Expressions',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Reading x as a number, forming expressions and collecting like terms.',
    position: 4,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Letters are placeholders for numbers',
      minutes: 8,
      body: L(
        'In algebra, x is simply a number we do not know yet. It obeys exactly the same rules as every other number.',
        'Only like terms can be combined: 4x and 3x are the same kind of thing, 5 and 3 are the same kind of thing, but 4x and 3 are not.',
        [
          ['Like terms', '4x + 3x means four x’s plus three x’s, which is seven x’s: 7x.'],
          ['Keep constants separate', '5a − 2a + 3: combine 5a − 2a = 3a, then carry the + 3 along: 3a + 3.'],
        ],
        [
          { problem: 'Simplify 4x + 3x', work: ['The terms share the same variable x.', 'Add the coefficients 4 + 3.'], answer: '7x' },
          { problem: 'Simplify 5a − 2a + 3', work: ['Combine the a terms: 5a − 2a = 3a.', 'Add the constant 3 separately.'], answer: '3a + 3' },
        ],
        ['4x + 3x is not 7x² — adding like terms never changes the power.', 'Do not merge a constant into a variable term: 3a + 3 is not 6a.'],
        [
          { prompt: 'Simplify 8y − 3y.', answer: '5y', explanation: 'Subtract the coefficients: 8 − 3 = 5.' },
          { prompt: 'Simplify 2p + 7 − p.', answer: 'p + 7', explanation: '2p − p = p, keep + 7.' },
        ],
      ),
    },
  },
  {
    id: 'c_dist',
    chapterId: 'ch_linear',
    name: 'Distributive Property',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Multiplying every term inside brackets, not just the first one.',
    position: 5,
    prerequisites: ['c_expr', 'c_ops'],
    lesson: {
      title: 'The bracket must be shared',
      minutes: 8,
      body: L(
        'When a number sits next to a bracket, it multiplies everything inside the bracket — every single term.',
        'a(b + c) = ab + ac. The multiplier is shared out term by term.',
        [
          ['Multiply each term', '3(x + 4) = 3·x + 3·4 = 3x + 12.'],
          ['Include the sign of each term', '2(3x − 5) = 6x − 10, because +2 × −5 = −10.'],
        ],
        [
          { problem: 'Expand 3(x + 4)', work: ['Multiply 3 by x: 3x.', 'Multiply 3 by 4: 12.', 'Write the terms together.'], answer: '3x + 12' },
          { problem: 'Expand 2(3x − 5)', work: ['2 × 3x = 6x.', '2 × (−5) = −10.'], answer: '6x − 10' },
        ],
        ['3(x + 4) is not 3x + 4 — the 4 is inside the bracket too.', 'Watch the sign on the second term, especially when the multiplier is negative.'],
        [
          { prompt: 'Expand 4(x + 2).', answer: '4x + 8', explanation: '4 × x = 4x and 4 × 2 = 8.' },
          { prompt: 'Expand 5(2a − 3).', answer: '10a − 15', explanation: '5 × 2a = 10a and 5 × (−3) = −15.' },
        ],
      ),
    },
  },
  {
    id: 'c_negsign',
    chapterId: 'ch_linear',
    name: 'Negative Signs in Brackets',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Distributing a negative multiplier so every sign inside the bracket flips.',
    position: 6,
    prerequisites: ['c_dist', 'c_neg'],
    lesson: {
      title: 'A minus in front changes every sign',
      minutes: 9,
      body: L(
        'A negative sign in front of a bracket multiplies every term inside by −1. That flips all of the signs, not just the first.',
        '−1 × anything changes its sign. Apply it to each term inside the bracket.',
        [
          ['Flip every sign', '−(x − 7) = −x + 7. The x becomes negative, the −7 becomes +7.'],
          ['Keep the multiplier attached', '−3(2x − 4) = −6x + 12, because −3 × −4 = +12.'],
          ['Two signs become one', '5 − (2 − 9) = 5 − 2 + 9 = 12.'],
        ],
        [
          { problem: 'Expand −3(2x − 4)', work: ['−3 × 2x = −6x.', '−3 × (−4) = +12.'], answer: '−6x + 12' },
          { problem: 'Expand −(x − 7)', work: ['Multiply x by −1: −x.', 'Multiply −7 by −1: +7.'], answer: '−x + 7' },
        ],
        ['−3(2x − 4) is not −6x − 12: negative × negative is positive.', 'Do not drop a minus sign in front of a bracket — distribute it.'],
        [
          { prompt: 'Expand −(2x + 5).', answer: '−2x − 5', explanation: 'Both signs flip.' },
          { prompt: 'Expand −4(x − 2).', answer: '−4x + 8', explanation: '−4 × x = −4x and −4 × (−2) = +8.' },
        ],
      ),
    },
  },
  {
    id: 'c_bal',
    chapterId: 'ch_linear',
    name: 'The Balance Idea',
    classLevel: 7,
    stage: 'bridge',
    summary: 'An equation is a balance: whatever you do to one side you must do to the other.',
    position: 7,
    prerequisites: ['c_expr'],
    lesson: {
      title: 'Equations are balanced scales',
      minutes: 7,
      body: L(
        'The “=” sign means both sides have the same value. Changing one side alone destroys that equality.',
        'Whatever operation you use, apply it to the whole of both sides.',
        [
          ['Undo with the opposite operation', 'x + 4 = 10: subtract 4 from both sides.'],
          ['Whole sides, not single terms', '2x = 14: divide both sides by 2, not just the left.'],
        ],
        [
          { problem: 'x + 4 = 10', work: ['The +4 is added to x, so subtract 4.', 'x + 4 − 4 = 10 − 4', 'x = 6'], answer: 'x = 6' },
          { problem: '2x = 14', work: ['2x means 2 times x, so divide both sides by 2.', '2x ÷ 2 = 14 ÷ 2', 'x = 7'], answer: 'x = 7' },
        ],
        ['Subtracting only on the left breaks the balance.', 'Dividing one side by 2 but not the other changes the value of the equation.'],
        [
          { prompt: 'For x + 9 = 15, what should you subtract from both sides?', answer: '9', explanation: 'Undo the +9 by subtracting 9 from both sides.' },
          { prompt: 'For 5x = 45, what should you do to both sides?', answer: 'divide by 5', explanation: 'Undo multiplication by dividing both sides by 5.' },
        ],
      ),
    },
  },

  // ---------------- current ----------------
  {
    id: 'c_isolate',
    chapterId: 'ch_linear',
    name: 'Solving One-Step Equations',
    classLevel: 8,
    stage: 'current',
    summary: 'Isolating the variable with a single inverse operation.',
    position: 8,
    prerequisites: ['c_bal', 'c_ops'],
    lesson: {
      title: 'Get x by itself',
      minutes: 8,
      body: L(
        'Solving means rewriting the equation until x stands alone on one side. One well-chosen inverse operation is usually enough.',
        'The inverse of + is −, of × is ÷, of ÷ is ×. Apply it to both sides.',
        [
          ['Undo addition or subtraction', 'x + 7 = 12 → subtract 7 from both sides → x = 5.'],
          ['Undo multiplication or division', 'x/3 = 6 → multiply both sides by 3 → x = 18.'],
          ['Carry the sign with you', '4x = −20 → divide both sides by 4 → x = −5.'],
        ],
        [
          { problem: '4x = −20', work: ['Divide both sides by 4.', '4x ÷ 4 = −20 ÷ 4', 'x = −5'], answer: 'x = −5' },
          { problem: 'x/3 = 6', work: ['Multiply both sides by 3.', 'x = 18'], answer: 'x = 18' },
        ],
        ['Dividing 20 by 4 and dropping the negative sign loses part of the answer.', 'x/3 = 6 is not x = 2 — multiply, do not divide.'],
        [
          { prompt: 'Solve x − 8 = 3.', answer: '11', explanation: 'Add 8 to both sides.' },
          { prompt: 'Solve 7x = 56.', answer: '8', explanation: 'Divide both sides by 7.' },
        ],
      ),
    },
  },
  {
    id: 'c_lin',
    chapterId: 'ch_linear',
    name: 'Linear Equations in One Variable',
    classLevel: 8,
    stage: 'current',
    summary: 'Two-step equations: undo addition or subtraction, then multiplication or division.',
    position: 9,
    prerequisites: ['c_isolate', 'c_negsign', 'c_frac'],
    lesson: {
      title: 'Two-step equations, one clear order',
      minutes: 10,
      body: L(
        'Most Class 8 equations need two inverse operations. The order matters: undo what is furthest from x first.',
        'Peel the layers in reverse: undo + or − first, then × or ÷. Expand brackets before undoing anything.',
        [
          ['Order of undoing', '3x − 5 = 16: add 5 to both sides (3x = 21), then divide by 3 (x = 7).'],
          ['Brackets first', '2(x + 3) = 14: expand or divide by 2 immediately — both give x = 4.'],
          ['Check your answer', 'Substitute back into the original equation. Both sides must match.'],
        ],
        [
          { problem: 'Solve 3x − 5 = 16', work: ['Add 5 to both sides: 3x = 21.', 'Divide both sides by 3: x = 7.', 'Check: 3(7) − 5 = 16 ✓'], answer: 'x = 7' },
          { problem: 'Solve 5 − 2x = 11', work: ['Subtract 5 from both sides: −2x = 6.', 'Divide by −2: x = −3.', 'Check: 5 − 2(−3) = 11 ✓'], answer: 'x = −3' },
        ],
        ['Do not move the −5 as +5 to the other side without subtracting it from both sides.', 'When dividing by a negative, the sign of the answer follows the division.'],
        [
          { prompt: 'Solve 2x + 7 = 15.', answer: '4', explanation: '2x = 8, so x = 4.' },
          { prompt: 'Solve x/5 − 1 = 3.', answer: '20', explanation: 'x/5 = 4, multiply both sides by 5.' },
        ],
      ),
    },
  },
  {
    id: 'c_multistep',
    chapterId: 'ch_linear',
    name: 'Variables on Both Sides',
    classLevel: 8,
    stage: 'current',
    summary: 'Collecting variable terms on one side and constants on the other.',
    position: 10,
    prerequisites: ['c_lin', 'c_dist'],
    lesson: {
      title: 'Gather the x’s together',
      minutes: 10,
      body: L(
        'When x appears on both sides, first move all x terms to one side and all numbers to the other.',
        'Choose the move that keeps the coefficient positive where you can — fewer sign mistakes.',
        [
          ['Move the smaller x term', '4x − 3 = 2x + 7: subtract 2x from both sides → 2x − 3 = 7.'],
          ['Then solve as usual', '2x = 10, so x = 5. Check in the original equation.'],
          ['Expand before collecting', '3(x − 1) = x + 5 → 3x − 3 = x + 5 → 2x = 8.'],
        ],
        [
          { problem: 'Solve 4x − 3 = 2x + 7', work: ['Subtract 2x from both sides: 2x − 3 = 7.', 'Add 3: 2x = 10.', 'Divide by 2: x = 5.'], answer: 'x = 5' },
          { problem: 'Solve 3(x − 1) = x + 5', work: ['Expand: 3x − 3 = x + 5.', 'Subtract x: 2x − 3 = 5.', 'Add 3 and divide by 2: x = 4.'], answer: 'x = 4' },
        ],
        ['Only move a term if you apply the same operation to both sides.', 'Forgetting to expand brackets before collecting like terms is the most common slip here.'],
        [
          { prompt: 'Solve 5x = 3x + 8.', answer: '4', explanation: 'Subtract 3x: 2x = 8.' },
          { prompt: 'Solve 2(x + 1) = x + 6.', answer: '4', explanation: '2x + 2 = x + 6 → x = 4.' },
        ],
      ),
    },
  },

  // ---------------- advanced ----------------
  {
    id: 'c_word',
    chapterId: 'ch_linear',
    name: 'Word Problems to Equations',
    classLevel: 8,
    stage: 'advanced',
    summary: 'Translating a situation into an equation, then solving and interpreting it.',
    position: 11,
    prerequisites: ['c_lin'],
    lesson: {
      title: 'From words to an equation',
      minutes: 9,
      body: L(
        'A word problem is an equation hiding in a story. Name the unknown, translate each sentence, then solve.',
        'Let x be what the question asks for. Translate one sentence at a time and check that the units match.',
        [
          ['Name the unknown', '“A number” becomes x.'],
          ['Translate carefully', '“multiplied by 4, then 7 subtracted” is 4x − 7.'],
          ['Undo in reverse order', 'If 4x − 7 = 25, first add 7, then divide by 4.'],
        ],
        [
          { problem: 'A number multiplied by 4, then 7 subtracted, gives 25. Find the number.', work: ['Let the number be x.', '4x − 7 = 25', '4x = 32', 'x = 8'], answer: '8' },
          { problem: 'The sum of three consecutive integers is 48. Find the smallest.', work: ['Let the integers be x, x+1, x+2.', '3x + 3 = 48', '3x = 45', 'x = 15'], answer: '15' },
        ],
        ['Undo operations in the reverse of the order they were applied.', 'Consecutive integers differ by 1, not 2.'],
        [
          { prompt: 'Twice a number plus 5 is 17. Find the number.', answer: '6', explanation: '2x + 5 = 17 → 2x = 12.' },
          { prompt: 'The sum of two consecutive integers is 31. Find the smaller.', answer: '15', explanation: 'x + (x+1) = 31 → 2x = 30.' },
        ],
      ),
    },
  },
  {
    id: 'c_verify',
    chapterId: 'ch_linear',
    name: 'Checking Solutions',
    classLevel: 8,
    stage: 'advanced',
    summary: 'Substituting a value back into the original equation to verify a solution.',
    position: 12,
    prerequisites: ['c_lin', 'c_ops'],
    lesson: {
      title: 'Always check your answer',
      minutes: 6,
      body: L(
        'A solution is only a solution if it makes the original equation true. Substituting takes ten seconds and catches most errors.',
        'Substitute the value for x in the original equation and evaluate both sides separately.',
        [
          ['Left side first', 'For 2x + 3 = 13 with x = 5: left = 10 + 3 = 13.'],
          ['Then the right side', 'Right = 13. Both sides equal, so x = 5 is correct.'],
        ],
        [
          { problem: 'Is x = 5 a solution of 2x + 3 = 13?', work: ['Left side: 2(5) + 3 = 13.', 'Right side: 13.', '13 = 13 ✓'], answer: 'Yes' },
          { problem: 'Is x = 2 a solution of 3x − 1 = 4?', work: ['Left side: 6 − 1 = 5.', 'Right side: 4.', '5 ≠ 4 ✗'], answer: 'No' },
        ],
        ['Do not substitute into only one side.', 'Keep the original equation in front of you while checking.'],
        [
          { prompt: 'Does x = 3 satisfy 4x − 2 = 10? Enter yes or no.', answer: 'yes', explanation: '4(3) − 2 = 10.' },
          { prompt: 'Does x = 1 satisfy 5x + 1 = 8? Enter yes or no.', answer: 'no', explanation: '5(1) + 1 = 6, not 8.' },
        ],
      ),
    },
  },

  // ---------------- rational numbers chapter ----------------
  {
    id: 'r_equiv',
    chapterId: 'ch_rational',
    name: 'Equivalent Fractions & Simplifying',
    classLevel: 6,
    stage: 'foundation',
    summary: 'Recognising equal fractions and reducing them to lowest terms.',
    position: 1,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'Same value, simpler form',
      minutes: 7,
      body: L(
        'Multiplying or dividing the numerator and denominator by the same non-zero number gives an equivalent fraction.',
        'A fraction is in simplest form when the only common factor of numerator and denominator is 1.',
        [
          ['Divide out common factors', '18/24 ÷ 6/6 = 3/4.'],
          ['Build up to compare', '3/5 = 12/20, because both parts were multiplied by 4.'],
        ],
        [
          { problem: 'Write 18/24 in simplest form', work: ['HCF of 18 and 24 is 6.', '18 ÷ 6 = 3, 24 ÷ 6 = 4.'], answer: '3/4' },
        ],
        ['Stopping at 9/12 is not simplest form — keep dividing until no common factor remains.', 'Only multiply or divide, never add, to make equivalent fractions.'],
        [
          { prompt: 'Simplify 12/16.', answer: '3/4', explanation: 'Divide both by 4.' },
          { prompt: 'Fill the blank: 2/3 = ?/15.', answer: '10', explanation: 'Multiply both parts by 5.' },
        ],
      ),
    },
  },
  {
    id: 'r_line',
    chapterId: 'ch_rational',
    name: 'Rational Numbers on the Number Line',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Placing positive and negative fractions and decimals on a number line.',
    position: 2,
    prerequisites: ['r_equiv', 'c_neg'],
    lesson: {
      title: 'Every rational number has a place',
      minutes: 7,
      body: L(
        'A rational number is any number that can be written as a fraction of integers. On the number line, negatives sit left of zero.',
        'To place or compare fractions, give them a common denominator.',
        [
          ['Locate by division', '−2/3 is two-thirds of the way from 0 to −1.'],
          ['Compare with a common denominator', '1/2 = 4/8 and 3/4 = 6/8, so 5/8 lies between them.'],
        ],
        [
          { problem: 'Which is larger, −3/4 or −1/2?', work: ['Common denominator 4: −3/4 and −2/4.', '−2/4 is further right.'], answer: '−1/2' },
        ],
        ['A negative fraction with a larger denominator is not automatically larger.', 'Compare positions, not digits.'],
        [
          { prompt: 'Which is greater, −1/2 or −3/5?', answer: '−1/2', explanation: '−0.5 > −0.6.' },
          { prompt: 'Which fraction lies between 1/3 and 1/2? (Enter 2/5 or 4/5)', answer: '2/5', explanation: '0.4 lies between 0.333… and 0.5.' },
        ],
      ),
    },
  },
  {
    id: 'r_addsub',
    chapterId: 'ch_rational',
    name: 'Adding & Subtracting Rational Numbers',
    classLevel: 8,
    stage: 'current',
    summary: 'Adding and subtracting fractions with negative signs and different denominators.',
    position: 3,
    prerequisites: ['r_equiv', 'c_neg'],
    lesson: {
      title: 'One denominator, then add',
      minutes: 9,
      body: L(
        'You can only add or subtract fractions once the denominators match. The signs of the numerators travel with them.',
        'Rewrite both fractions over the LCM, then combine numerators — including their signs.',
        [
          ['Find the LCM', 'For 4 and 2, the LCM is 4.'],
          ['Rewrite and combine', '−3/4 + 2/4 = −1/4.'],
          ['Minus a negative', '2/3 − (−1/6) = 4/6 + 1/6 = 5/6.'],
        ],
        [
          { problem: '−3/4 + 1/2', work: ['LCM 4: 1/2 = 2/4.', '−3/4 + 2/4 = −1/4'], answer: '−1/4' },
          { problem: '2/3 − (−1/6)', work: ['LCM 6: 2/3 = 4/6.', 'Subtracting −1/6 means adding 1/6.'], answer: '5/6' },
        ],
        ['Never add the denominators.', 'Subtracting a negative fraction increases the value.'],
        [
          { prompt: 'Compute 1/2 − 3/4.', answer: '−1/4', explanation: '2/4 − 3/4 = −1/4.' },
          { prompt: 'Compute −1/3 + 1/2.', answer: '1/6', explanation: '−2/6 + 3/6 = 1/6.' },
        ],
      ),
    },
  },
  {
    id: 'r_muldiv',
    chapterId: 'ch_rational',
    name: 'Multiplying & Dividing Rational Numbers',
    classLevel: 8,
    stage: 'current',
    summary: 'Multiplying straight across, dividing by multiplying by the reciprocal, handling signs.',
    position: 4,
    prerequisites: ['r_equiv', 'c_neg'],
    lesson: {
      title: 'Multiply across, divide by flipping',
      minutes: 8,
      body: L(
        'Multiplication of fractions needs no common denominator. Division becomes multiplication by the reciprocal.',
        'a/b ÷ c/d = a/b × d/c. Signs follow the same rules as integers.',
        [
          ['Multiply across and simplify', '(−2/5) × (15/8) = −30/40 = −3/4.'],
          ['Flip the second fraction', '(3/4) ÷ (9/8) = 3/4 × 8/9 = 24/36 = 2/3.'],
        ],
        [
          { problem: '(−2/5) × (15/8)', work: ['Multiply: −30/40.', 'Simplify by 10.'], answer: '−3/4' },
          { problem: '(3/4) ÷ (9/8)', work: ['Reciprocal of 9/8 is 8/9.', '3/4 × 8/9 = 24/36'], answer: '2/3' },
        ],
        ['Do not flip the first fraction when dividing.', 'A negative times a positive stays negative.'],
        [
          { prompt: 'Compute (2/3) × (9/4).', answer: '3/2', explanation: '18/12 simplifies to 3/2.' },
          { prompt: 'Compute (1/2) ÷ (1/4).', answer: '2', explanation: '1/2 × 4/1 = 2.' },
        ],
      ),
    },
  },
  {
    id: 'r_decimal',
    chapterId: 'ch_rational',
    name: 'Fractions & Decimals',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Converting between terminating decimals and fractions.',
    position: 5,
    prerequisites: ['r_equiv'],
    lesson: {
      title: 'Decimals are fractions in disguise',
      minutes: 6,
      body: L(
        '0.35 means 35 hundredths. Every terminating decimal can be written as a fraction with a power of ten as denominator.',
        'Divide by 10, 100, 1000… according to the number of decimal places, then simplify.',
        [
          ['Decimal to fraction', '0.125 = 125/1000 = 1/8.'],
          ['Fraction to decimal', '7/20 = 35/100 = 0.35 — make the denominator a power of ten.'],
        ],
        [
          { problem: 'Write 0.125 as a fraction', work: ['Three decimal places → denominator 1000.', '125/1000', 'Divide by 125.'], answer: '1/8' },
          { problem: 'Write 7/20 as a decimal', work: ['Multiply by 5 to reach hundredths: 35/100.', '35 hundredths is 0.35.'], answer: '0.35' },
        ],
        ['Do not count decimal places incorrectly — 0.125 is thousandths, not hundredths.', 'Always simplify the fraction at the end.'],
        [
          { prompt: 'Write 0.75 as a fraction in simplest form.', answer: '3/4', explanation: '75/100 ÷ 25.' },
          { prompt: 'Write 3/8 as a decimal.', answer: '0.375', explanation: '375/1000.' },
        ],
      ),
    },
  },
  // ---------------- fractions & decimals chapter (Class 6) ----------------
  {
    id: 'fd_place',
    chapterId: 'ch_fracdec',
    name: 'Decimal Place Value',
    classLevel: 6,
    stage: 'foundation',
    summary: 'Reading decimals by place value and comparing them fairly.',
    position: 1,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'Decimals are place-value fractions',
      minutes: 7,
      body: L(
        '0.7 and 0.65 look similar, but one is larger. Decimal digits are not counts — each position is worth ten times less than the one before.',
        'Compare decimals by their place value, not by how many digits they have.',
        [
          ['Each place is a fraction', '0.7 means 7 tenths; 0.65 means 6 tenths and 5 hundredths.'],
          ['Line up the places', 'Write 0.7 as 0.70 so both numbers are measured in hundredths.'],
          ['Compare left to right', '0.70 > 0.65 because 7 tenths is more than 6 tenths.'],
        ],
        [
          { problem: 'Which is greater, 0.7 or 0.65?', work: ['0.7 = 0.70', 'Compare tenths: 7 > 6'], answer: '0.7' },
          { problem: 'Write 0.4 as a fraction in simplest form', work: ['0.4 is 4 tenths', '4/10', 'Divide both parts by 2'], answer: '2/5' },
        ],
        ['A longer decimal is not automatically larger: 0.65 < 0.7.', 'Do not read 0.65 as sixty-five tenths.'],
        [
          { prompt: 'Which is greater, 0.3 or 0.25?', answer: '0.3', explanation: '0.30 > 0.25.' },
          { prompt: 'Write 0.25 as a fraction in simplest form.', answer: '1/4', explanation: '25/100 = 1/4.' },
        ],
      ),
    },
  },
  {
    id: 'fd_decadd',
    chapterId: 'ch_fracdec',
    name: 'Adding & Subtracting Decimals',
    classLevel: 6,
    stage: 'bridge',
    summary: 'Adding and subtracting decimals by aligning place values.',
    position: 2,
    prerequisites: ['fd_place'],
    lesson: {
      title: 'Line up the decimal points',
      minutes: 8,
      body: L(
        'Decimal addition works exactly like whole-number addition, as long as tenths are added to tenths and hundredths to hundredths.',
        'Write the numbers so the decimal points sit under each other, fill empty places with zeros, then add or subtract column by column.',
        [
          ['Align the points', 'Write 3.20 above 0.75 so the places match.'],
          ['Fill empty places with zeros', 'A missing hundredth is 0, not an empty gap.'],
          ['Bring the point straight down', 'The decimal point in the answer sits under the points above.'],
        ],
        [
          { problem: '0.7 + 0.45', work: ['0.70 + 0.45', 'Hundredths: 0 + 5 = 5', 'Tenths: 7 + 4 = 11, carry 1'], answer: '1.15' },
          { problem: '3.2 − 0.75', work: ['3.20 − 0.75', 'Borrow from the tenths', '2.45'], answer: '2.45' },
        ],
        ['Adding digits without aligning points gives 0.52 for 0.7 + 0.45.', 'Do not drop the zero placeholder in 3.20.'],
        [
          { prompt: 'What is 0.6 + 0.35?', answer: '0.95', explanation: '0.60 + 0.35 = 0.95.' },
          { prompt: 'What is 4.1 − 0.8?', answer: '3.3', explanation: '4.10 − 0.80 = 3.30.' },
        ],
      ),
    },
  },
  {
    id: 'fd_fracqty',
    chapterId: 'ch_fracdec',
    name: 'Fraction of a Quantity',
    classLevel: 6,
    stage: 'bridge',
    summary: 'Finding a fraction of a whole number by dividing and multiplying.',
    position: 3,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'Divide into parts, then take some',
      minutes: 7,
      body: L(
        '“Three quarters of 20” means: split 20 into four equal parts, then take three of them.',
        'To find a/b of a number, divide by b (the part size) and multiply by a (how many parts).',
        [
          ['Divide first', '3/4 of 20: 20 ÷ 4 = 5, so each quarter is 5.'],
          ['Multiply', 'Three quarters: 5 × 3 = 15.'],
          ['Check the size', 'A fraction less than 1 must give a result smaller than the whole.'],
        ],
        [
          { problem: 'What is 3/4 of 20?', work: ['20 ÷ 4 = 5', '5 × 3 = 15'], answer: '15' },
          { problem: 'What is 2/5 of 30?', work: ['30 ÷ 5 = 6', '6 × 2 = 12'], answer: '12' },
        ],
        ['Multiplying by the numerator without dividing first gives 60 — bigger than the whole.', 'Dividing by the numerator and multiplying by the denominator flips the fraction.'],
        [
          { prompt: 'What is 1/3 of 18?', answer: '6', explanation: '18 ÷ 3 = 6.' },
          { prompt: 'What is 5/8 of 40?', answer: '25', explanation: '40 ÷ 8 = 5, then 5 × 5 = 25.' },
        ],
      ),
    },
  },
  {
    id: 'fd_decmul',
    chapterId: 'ch_fracdec',
    name: 'Multiplying & Dividing Decimals',
    classLevel: 6,
    stage: 'current',
    summary: 'Multiplying and dividing decimals, and placing the decimal point correctly.',
    position: 4,
    prerequisites: ['fd_decadd', 'c_frac'],
    lesson: {
      title: 'Work with whole numbers, then place the point',
      minutes: 9,
      body: L(
        'A decimal is a whole number with a place-value label. Multiply or divide as if the labels were not there, then restore the point.',
        'For multiplication, count the total decimal places in the factors. For division by a decimal, multiply both numbers by the same power of ten first.',
        [
          ['Ignore the points while multiplying', '0.6 × 4 becomes 6 × 4 = 24.'],
          ['Count decimal places', '0.6 has one decimal place, so the answer is 2.4.'],
          ['Scale before dividing', '4.8 ÷ 0.6 = 48 ÷ 6 = 8, because both numbers were multiplied by 10.'],
        ],
        [
          { problem: '0.6 × 0.4', work: ['6 × 4 = 24', 'Two decimal places in total', '0.24'], answer: '0.24' },
          { problem: '4.8 ÷ 0.6', work: ['Multiply both numbers by 10: 48 ÷ 6', '8'], answer: '8' },
        ],
        ['Do not place the point by counting digits in the answer; count the decimal places in the factors.', 'Dividing by 0.6 gives a larger answer than dividing by 6, not a smaller one.'],
        [
          { prompt: 'What is 1.25 × 4?', answer: '5', explanation: '125 × 4 = 500, and two decimal places give 5.00.' },
          { prompt: 'What is 0.9 ÷ 0.3?', answer: '3', explanation: '9 ÷ 3 = 3.' },
        ],
      ),
    },
  },
  {
    id: 'fd_context',
    chapterId: 'ch_fracdec',
    name: 'Fractions & Decimals in Context',
    classLevel: 6,
    stage: 'advanced',
    summary: 'Using fractions and decimals to solve measurement, money and recipe problems.',
    position: 5,
    prerequisites: ['fd_fracqty', 'fd_decmul'],
    lesson: {
      title: 'Choose the operation the story describes',
      minutes: 8,
      body: L(
        'Real problems mix fractions and decimals with units. The arithmetic is the easy part once you know what changes and what repeats.',
        'Add or subtract when quantities combine or are removed. Multiply when a quantity is repeated or scaled.',
        [
          ['Name what changes', 'Cutting a length is subtraction; repeating a recipe is multiplication.'],
          ['Keep units aligned', 'Metres with metres, rupees with rupees.'],
          ['Check the size of the answer', 'A remaining length must be smaller than the original.'],
        ],
        [
          { problem: 'A ribbon is 2.5 m long. You cut off 0.75 m. How much remains?', work: ['2.50 − 0.75', 'Borrow across the decimal point', '1.75'], answer: '1.75 m' },
          { problem: 'A recipe needs 3/4 cup of milk for one batch. How much for 2 batches?', work: ['3/4 × 2', '6/4', 'Simplify'], answer: '3/2 cups' },
        ],
        ['2.5 − 0.75 is not 1.25; align the place values before subtracting.', 'Doubling a fraction means multiplying by 2, not squaring it.'],
        [
          { prompt: 'A 1.5 m rope loses 0.4 m. How much is left?', answer: '1.1 m', explanation: '1.50 − 0.40 = 1.10.' },
          { prompt: 'One batch uses 2/5 kg. How much for 3 batches?', answer: '6/5 kg', explanation: '2/5 × 3 = 6/5.' },
        ],
      ),
    },
  },

  // ---------------- simple equations chapter (Class 7) ----------------
  {
    id: 'se_meaning',
    chapterId: 'ch_simple_eq',
    name: 'Equations as Statements',
    classLevel: 7,
    stage: 'foundation',
    summary: 'Reading an equation as a sentence about an unknown number.',
    position: 1,
    prerequisites: ['c_expr'],
    lesson: {
      title: 'An equation is a sentence',
      minutes: 7,
      body: L(
        '“A number plus 6 is 14” is a sentence with a missing word. Algebra writes that sentence as x + 6 = 14.',
        'Each side of the equals sign is a complete expression, and the sentence claims they have the same value.',
        [
          ['Translate the words', '“plus” means +, “times” means ×, “is” means =.'],
          ['Test a value', 'Substitute the candidate into the sentence; only a true sentence is a solution.'],
        ],
        [
          { problem: 'Which equation says “a number plus 6 is 14”?', work: ['Name the unknown x.', '“plus 6” adds 6.', '“is 14” gives the equals sign.'], answer: 'x + 6 = 14' },
          { problem: 'Which value makes x − 3 = 9 true?', work: ['Try x = 6: 6 − 3 = 3, not 9.', 'Try x = 12: 12 − 3 = 9 ✓'], answer: '12' },
        ],
        ['“A number times 6” is 6x, not x + 6.', 'A value that makes one side equal to the other by accident still has to work in the original sentence.'],
        [
          { prompt: 'Write “a number minus 5 is 12” as an equation.', answer: 'x-5=12', explanation: 'The unknown minus 5 equals 12.' },
          { prompt: 'Which value makes x + 4 = 11 true?', answer: '7', explanation: '7 + 4 = 11.' },
        ],
      ),
    },
  },
  {
    id: 'se_transpose',
    chapterId: 'ch_simple_eq',
    name: 'Moving Terms Across',
    classLevel: 7,
    stage: 'bridge',
    summary: 'Undoing addition, subtraction, multiplication and division on both sides.',
    position: 2,
    prerequisites: ['se_meaning', 'c_bal'],
    lesson: {
      title: 'Move a term by undoing it',
      minutes: 8,
      body: L(
        'A term moves to the other side only because the same operation was applied to both sides. That is what keeps the sentence true.',
        'Undo addition or subtraction first, then multiplication or division. The operation furthest from the unknown goes first.',
        [
          ['Undo the constant', 'In 5x + 2 = 17, subtract 2 from both sides to get 5x = 15.'],
          ['Undo the multiplier', 'Then divide both sides by 5 to get x = 3.'],
          ['A fraction bar is division', 'y/4 = 9 means y ÷ 4 = 9, so multiply both sides by 4.'],
        ],
        [
          { problem: 'In 5x + 2 = 17, what is the first step?', work: ['The +2 is added to 5x.', 'Undo it by subtracting 2 from both sides.'], answer: 'Subtract 2 from both sides' },
          { problem: 'Solve y/4 = 9', work: ['y is divided by 4.', 'Multiply both sides by 4.', 'y = 36'], answer: '36' },
        ],
        ['Dividing by 5 before removing the +2 is out of order.', 'y/4 = 9 is not y = 2.25 — multiplying undoes division.'],
        [
          { prompt: 'In 3x − 4 = 11, what do you add to both sides?', answer: '4', explanation: 'Add 4 to undo the −4.' },
          { prompt: 'Solve m/5 = 8.', answer: '40', explanation: 'Multiply both sides by 5.' },
        ],
      ),
    },
  },
  {
    id: 'se_solve',
    chapterId: 'ch_simple_eq',
    name: 'Solving Simple Equations',
    classLevel: 7,
    stage: 'current',
    summary: 'Two-step equations solved by undoing the operations in reverse order.',
    position: 3,
    prerequisites: ['se_transpose'],
    lesson: {
      title: 'Two steps, in the right order',
      minutes: 9,
      body: L(
        'Most Class 7 equations apply two operations to the unknown. Undo them in reverse order and the unknown ends up alone.',
        'Undo + or − first, then × or ÷. Check by substituting your answer into the original equation.',
        [
          ['Remove the constant', '4x + 3 = 23 → 4x = 20.'],
          ['Remove the multiplier', '4x = 20 → x = 5.'],
          ['Watch a negative multiplier', '7 − 2x = 1 → −2x = −6 → x = 3.'],
        ],
        [
          { problem: 'Solve 4x + 3 = 23', work: ['Subtract 3: 4x = 20', 'Divide by 4: x = 5', 'Check: 4(5) + 3 = 23 ✓'], answer: '5' },
          { problem: 'Solve 7 − 2x = 1', work: ['Subtract 7: −2x = −6', 'Divide by −2: x = 3'], answer: '3' },
        ],
        ['Do not divide 23 by 4 before removing the +3.', 'A negative divided by a negative gives a positive answer.'],
        [
          { prompt: 'Solve 2x + 9 = 21.', answer: '6', explanation: '2x = 12, so x = 6.' },
          { prompt: 'Solve 5 − 3x = −4.', answer: '3', explanation: '−3x = −9, so x = 3.' },
        ],
      ),
    },
  },
  {
    id: 'se_brackets',
    chapterId: 'ch_simple_eq',
    name: 'Equations with Brackets',
    classLevel: 7,
    stage: 'current',
    summary: 'Solving equations where the unknown sits inside a bracket.',
    position: 4,
    prerequisites: ['se_solve', 'c_dist'],
    lesson: {
      title: 'Deal with the bracket first',
      minutes: 9,
      body: L(
        'When a bracket is multiplied by a number, either expand it or divide both sides by that number. Both are valid — choose the one with less arithmetic.',
        'Expanding uses the distributive property: a(b + c) = ab + ac. Dividing by the multiplier is faster when the bracket is already the whole left side.',
        [
          ['Expand carefully', '3(x + 2) = 3x + 6, not 3x + 2.'],
          ['Or divide first', '3(x + 2) = 21 → x + 2 = 7 → x = 5.'],
          ['Keep the signs', '2(x − 4) = 2x − 8.'],
        ],
        [
          { problem: 'Solve 3(x + 2) = 21', work: ['Divide both sides by 3: x + 2 = 7', 'Subtract 2: x = 5'], answer: '5' },
          { problem: 'Solve 2(x − 4) = 10', work: ['Divide both sides by 2: x − 4 = 5', 'Add 4: x = 9'], answer: '9' },
        ],
        ['Multiplying only the x term inside the bracket is the most common error.', 'After dividing, subtract or add the constant — do not repeat the division.'],
        [
          { prompt: 'Solve 4(x + 1) = 24.', answer: '5', explanation: 'x + 1 = 6, so x = 5.' },
          { prompt: 'Solve 5(x − 2) = 15.', answer: '5', explanation: 'x − 2 = 3, so x = 5.' },
        ],
      ),
    },
  },
  {
    id: 'se_word',
    chapterId: 'ch_simple_eq',
    name: 'Forming Equations from Statements',
    classLevel: 7,
    stage: 'advanced',
    summary: 'Turning a described situation into an equation, then solving it.',
    position: 5,
    prerequisites: ['se_brackets', 'se_solve'],
    lesson: {
      title: 'From a sentence to a solution',
      minutes: 8,
      body: L(
        'Word problems are equations in disguise. Name the unknown, translate one phrase at a time, then solve and check against the story.',
        'Let x be exactly what the question asks for, then read the operations in the order they are described.',
        [
          ['Name the unknown', '“A number” becomes x.'],
          ['Translate in order', '“Tripled and then decreased by 7” is 3x − 7.'],
          ['Check against the story', 'Substitute the answer and confirm the sentence is true.'],
        ],
        [
          { problem: 'A number is tripled, then decreased by 7, giving 20. Find the number.', work: ['3x − 7 = 20', 'Add 7: 3x = 27', 'Divide by 3: x = 9'], answer: '9' },
          { problem: 'The sum of two consecutive integers is 25. What is the smaller?', work: ['x + (x + 1) = 25', '2x + 1 = 25', '2x = 24, so x = 12'], answer: '12' },
        ],
        ['Undoing in the wrong order changes the answer: (20 − 7) ÷ 3 is not the solution of 3x − 7 = 20.', 'Consecutive integers differ by 1, and the question asks for the smaller one.'],
        [
          { prompt: 'Twice a number plus 3 is 17. Find the number.', answer: '7', explanation: '2x = 14, so x = 7.' },
          { prompt: 'The sum of two consecutive integers is 31. Find the smaller.', answer: '15', explanation: '2x + 1 = 31, so x = 15.' },
        ],
      ),
    },
  },
];

export const QUESTIONS: SeedQuestion[] = [
  // c_ops
  {
    id: 'q_ops_1',
    conceptId: 'c_ops',
    chapterId: 'ch_linear',
    prompt: 'What is −7 + 12?',
    help: 'Start at −7 on the number line and move right.',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '-19', misconception: 'Added the magnitudes and kept the negative sign.', conceptId: 'c_neg', explanation: 'Adding a positive number moves you right, towards zero and beyond, so −7 + 12 = 5, not −19.' },
      { answer: '19', misconception: 'Ignored the sign of −7.', conceptId: 'c_neg', explanation: 'The first number is negative, so the result is 12 − 7 = 5.' },
    ],
    explanation: 'Start at −7 and move 12 steps right: −7 + 12 = 5.',
    difficulty: 1,
  },
  {
    id: 'q_ops_2',
    conceptId: 'c_ops',
    chapterId: 'ch_linear',
    prompt: 'Compute 18 − (−6).',
    help: 'Two minus signs next to each other.',
    answerSpec: { type: 'numeric', value: 24 },
    misconceptions: [
      { answer: '12', misconception: 'Subtracted the magnitudes and ignored that the second number is negative.', conceptId: 'c_neg', explanation: 'Subtracting a negative number is the same as adding: 18 − (−6) = 18 + 6 = 24.' },
    ],
    explanation: 'Subtracting a negative is adding, so 18 + 6 = 24.',
    difficulty: 1,
  },

  // c_neg
  {
    id: 'q_neg_1',
    conceptId: 'c_neg',
    chapterId: 'ch_linear',
    prompt: 'Which number is greater: −9 or −4?',
    options: [
      { id: 'a', label: '−9' },
      { id: 'b', label: '−4' },
    ],
    answerSpec: { type: 'choice', correctId: 'b' },
    misconceptions: [
      { answer: 'a', misconception: 'Assumed the larger digit means a larger number.', conceptId: 'c_neg', explanation: 'On the number line −4 sits to the right of −9, so −4 is greater.' },
    ],
    explanation: '−4 is to the right of −9 on the number line, so −4 > −9.',
    difficulty: 1,
  },
  {
    id: 'q_neg_2',
    conceptId: 'c_neg',
    chapterId: 'ch_linear',
    prompt: 'Evaluate (−5) × (−3).',
    answerSpec: { type: 'numeric', value: 15 },
    misconceptions: [
      { answer: '-15', misconception: 'Treated a product of two negatives as negative.', conceptId: 'c_neg', explanation: 'Two negative factors cancel: (−5) × (−3) = +15.' },
    ],
    explanation: 'A negative times a negative is positive, so 5 × 3 = 15.',
    difficulty: 1,
  },

  // c_frac
  {
    id: 'q_frac_1',
    conceptId: 'c_frac',
    chapterId: 'ch_linear',
    prompt: 'Simplify 6/8. Enter a fraction such as 3/4.',
    answerSpec: { type: 'fraction', num: 3, den: 4 },
    misconceptions: [
      { answer: '3/8', misconception: 'Divided only the numerator by the common factor.', conceptId: 'c_frac', explanation: 'Both parts must be divided by 2: 6/8 = 3/4.' },
    ],
    explanation: 'Divide numerator and denominator by 2: 6/8 = 3/4.',
    difficulty: 1,
  },
  {
    id: 'q_frac_2',
    conceptId: 'c_frac',
    chapterId: 'ch_linear',
    prompt: 'What is 1/2 + 1/3? Give the answer as a fraction.',
    help: 'Use a common denominator of 6.',
    answerSpec: { type: 'fraction', num: 5, den: 6 },
    misconceptions: [
      { answer: '2/5', misconception: 'Added the numerators and the denominators separately.', conceptId: 'c_frac', explanation: 'Denominators are the size of the pieces, not counts. Rewrite as 3/6 + 2/6 = 5/6.' },
      { answer: '1/6', misconception: 'Multiplied the fractions instead of adding them.', conceptId: 'c_frac', explanation: 'This is an addition: 3/6 + 2/6 = 5/6.' },
    ],
    explanation: 'Rewrite over 6: 3/6 + 2/6 = 5/6.',
    difficulty: 2,
  },
  {
    id: 'q_frac_3',
    conceptId: 'c_frac',
    chapterId: 'ch_linear',
    prompt: 'What is 2/3 × 3/4? Give the answer as a fraction in simplest form.',
    answerSpec: { type: 'fraction', num: 1, den: 2 },
    misconceptions: [
      { answer: '5/7', misconception: 'Added the fractions instead of multiplying.', conceptId: 'c_frac', explanation: 'Multiply across: 6/12 = 1/2.' },
    ],
    explanation: 'Multiply across: (2×3)/(3×4) = 6/12 = 1/2.',
    difficulty: 2,
  },

  // c_expr
  {
    id: 'q_expr_1',
    conceptId: 'c_expr',
    chapterId: 'ch_linear',
    prompt: 'Simplify 4x + 3x.',
    answerSpec: { type: 'expression', value: '7x' },
    misconceptions: [
      { answer: '7x^2', misconception: 'Multiplied the variable when adding like terms.', conceptId: 'c_expr', explanation: 'Adding like terms adds the counts: four x’s plus three x’s is seven x’s, 7x.' },
    ],
    explanation: 'Add the coefficients: 4 + 3 = 7, giving 7x.',
    difficulty: 1,
  },
  {
    id: 'q_expr_2',
    conceptId: 'c_expr',
    chapterId: 'ch_linear',
    prompt: 'Simplify 5a − 2a + 3.',
    answerSpec: { type: 'expression', value: '3a+3' },
    misconceptions: [
      { answer: '6a', misconception: 'Merged a constant into a variable term.', conceptId: 'c_expr', explanation: '3a and 3 are not like terms. Only 5a − 2a combines to 3a, giving 3a + 3.' },
    ],
    explanation: 'Combine the a terms: 3a, then keep the constant: 3a + 3.',
    difficulty: 2,
  },

  // c_dist
  {
    id: 'q_dist_1',
    conceptId: 'c_dist',
    chapterId: 'ch_linear',
    prompt: 'Expand 3(x + 4).',
    answerSpec: { type: 'expression', value: '3x+12' },
    misconceptions: [
      { answer: '3x+4', misconception: 'Multiplied only the first term inside the bracket.', conceptId: 'c_dist', explanation: 'The 3 multiplies both x and 4: 3x + 12.' },
    ],
    explanation: '3 × x = 3x and 3 × 4 = 12, so 3x + 12.',
    difficulty: 1,
  },
  {
    id: 'q_dist_2',
    conceptId: 'c_dist',
    chapterId: 'ch_linear',
    prompt: 'Expand 2(3x − 5).',
    answerSpec: { type: 'expression', value: '6x-10' },
    misconceptions: [
      { answer: '6x-5', misconception: 'Multiplied only the first term inside the bracket.', conceptId: 'c_dist', explanation: '2 × 3x = 6x and 2 × (−5) = −10, so 6x − 10.' },
    ],
    explanation: 'Distribute the 2 to both terms: 6x − 10.',
    difficulty: 2,
  },

  // c_negsign
  {
    id: 'q_neg_3',
    conceptId: 'c_negsign',
    chapterId: 'ch_linear',
    prompt: 'Expand −3(2x − 4).',
    help: 'The multiplier is negative, so both signs inside change.',
    answerSpec: { type: 'expression', value: '-6x+12' },
    misconceptions: [
      { answer: '-6x-12', misconception: 'Distributed the minus to the first term only.', conceptId: 'c_negsign', explanation: '−3 × (−4) = +12, so the correct expansion is −6x + 12.' },
      { answer: '6x-12', misconception: 'Ignored the negative sign in front of the bracket.', conceptId: 'c_negsign', explanation: 'The multiplier is −3, not 3: −6x + 12.' },
    ],
    explanation: '−3 × 2x = −6x and −3 × (−4) = +12, so −6x + 12.',
    difficulty: 2,
  },
  {
    id: 'q_neg_4',
    conceptId: 'c_negsign',
    chapterId: 'ch_linear',
    prompt: 'Expand −(x − 7).',
    answerSpec: { type: 'expression', value: '-x+7' },
    misconceptions: [
      { answer: '-x-7', misconception: 'Flipped only the first sign inside the bracket.', conceptId: 'c_negsign', explanation: 'The minus multiplies both terms: −x + 7.' },
      { answer: 'x-7', misconception: 'Dropped the minus in front of the bracket.', conceptId: 'c_negsign', explanation: 'A minus in front multiplies every term by −1: −x + 7.' },
    ],
    explanation: '−1 × x = −x and −1 × (−7) = +7, giving −x + 7.',
    difficulty: 2,
  },
  {
    id: 'q_neg_5',
    conceptId: 'c_negsign',
    chapterId: 'ch_linear',
    prompt: 'Simplify 5 − (2 − 9).',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '-6', misconception: 'Distributed the minus to the first term only.', conceptId: 'c_negsign', explanation: '5 − (2 − 9) = 5 − 2 + 9 = 12, not 5 − 2 − 9.' },
      { answer: '2', misconception: 'Evaluated the bracket but kept the wrong sign.', conceptId: 'c_negsign', explanation: 'Inside the bracket 2 − 9 = −7, and 5 − (−7) = 12.' },
    ],
    explanation: 'First 2 − 9 = −7, then 5 − (−7) = 12.',
    difficulty: 3,
  },

  // c_bal
  {
    id: 'q_bal_1',
    conceptId: 'c_bal',
    chapterId: 'ch_linear',
    prompt: 'In x + 4 = 10, which move keeps the equation balanced?',
    options: [
      { id: 'a', label: 'Subtract 4 from both sides' },
      { id: 'b', label: 'Subtract 4 from the left side only' },
      { id: 'c', label: 'Add 4 to the right side only' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Applied an operation to one side only.', conceptId: 'c_bal', explanation: 'An equation stays true only if the same operation is applied to both sides.' },
      { answer: 'c', misconception: 'Applied different operations to the two sides.', conceptId: 'c_bal', explanation: 'To undo +4 you subtract 4 from both sides.' },
    ],
    explanation: 'Subtract 4 from both sides: x = 6.',
    difficulty: 1,
  },
  {
    id: 'q_bal_2',
    conceptId: 'c_bal',
    chapterId: 'ch_linear',
    prompt: 'For 2x = 14, which move solves for x while keeping the balance?',
    options: [
      { id: 'a', label: 'Divide both sides by 2' },
      { id: 'b', label: 'Divide only the left side by 2' },
      { id: 'c', label: 'Subtract 2 from both sides' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Applied an operation to one side only.', conceptId: 'c_bal', explanation: 'Dividing only the left side changes the value; both sides must be divided by 2.' },
      { answer: 'c', misconception: 'Used the wrong inverse operation.', conceptId: 'c_isolate', explanation: '2x is a product, so divide by 2 rather than subtracting 2.' },
    ],
    explanation: 'Divide both sides by 2: x = 7.',
    difficulty: 1,
  },

  // c_isolate
  {
    id: 'q_iso_1',
    conceptId: 'c_isolate',
    chapterId: 'ch_linear',
    prompt: 'Solve x + 7 = 12.',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '19', misconception: 'Added instead of subtracting the same number.', conceptId: 'c_bal', explanation: 'Subtract 7 from both sides: x = 5.' },
    ],
    explanation: 'Subtract 7 from both sides: x = 5.',
    difficulty: 1,
  },
  {
    id: 'q_iso_2',
    conceptId: 'c_isolate',
    chapterId: 'ch_linear',
    prompt: 'Solve 4x = −20.',
    answerSpec: { type: 'numeric', value: -5 },
    misconceptions: [
      { answer: '5', misconception: 'Lost the negative sign while dividing.', conceptId: 'c_neg', explanation: '−20 ÷ 4 = −5. The sign travels with the number.' },
    ],
    explanation: 'Divide both sides by 4: x = −5.',
    difficulty: 2,
  },
  {
    id: 'q_iso_3',
    conceptId: 'c_isolate',
    chapterId: 'ch_linear',
    prompt: 'Solve x/3 = 6.',
    answerSpec: { type: 'numeric', value: 18 },
    misconceptions: [
      { answer: '2', misconception: 'Divided by 3 instead of multiplying by 3.', conceptId: 'c_isolate', explanation: 'x is being divided by 3, so multiply both sides by 3: x = 18.' },
    ],
    explanation: 'Multiply both sides by 3: x = 18.',
    difficulty: 2,
  },

  // c_lin
  {
    id: 'q_lin_1',
    conceptId: 'c_lin',
    chapterId: 'ch_linear',
    prompt: 'Solve 3x − 5 = 16.',
    answerSpec: { type: 'numeric', value: 7 },
    misconceptions: [
      { answer: '11/3', misconception: 'Moved the −5 term across the equals sign without changing its sign.', conceptId: 'c_negsign', explanation: 'Add 5 to both sides first: 3x = 21, then x = 7.' },
      { answer: '3.67', misconception: 'Moved the −5 term across the equals sign without changing its sign.', conceptId: 'c_negsign', explanation: 'Add 5 to both sides first: 3x = 21, then x = 7.' },
    ],
    explanation: 'Add 5 to both sides: 3x = 21, then divide by 3: x = 7.',
    difficulty: 2,
  },
  {
    id: 'q_lin_2',
    conceptId: 'c_lin',
    chapterId: 'ch_linear',
    prompt: 'Solve 2(x + 3) = 14.',
    help: 'Divide both sides by 2 or expand the bracket first.',
    answerSpec: { type: 'numeric', value: 4 },
    misconceptions: [
      { answer: '5.5', misconception: 'Multiplied only the x inside the bracket.', conceptId: 'c_dist', explanation: '2(x + 3) = 2x + 6, so 2x = 8 and x = 4.' },
      { answer: '8.5', misconception: 'Added 3 after dividing instead of subtracting.', conceptId: 'c_lin', explanation: 'Dividing by 2 gives x + 3 = 7, so x = 4.' },
    ],
    explanation: 'Divide both sides by 2: x + 3 = 7, so x = 4.',
    difficulty: 2,
  },
  {
    id: 'q_lin_3',
    conceptId: 'c_lin',
    chapterId: 'ch_linear',
    prompt: 'Solve 5 − 2x = 11.',
    answerSpec: { type: 'numeric', value: -3 },
    misconceptions: [
      { answer: '3', misconception: 'Lost a negative sign when dividing.', conceptId: 'c_neg', explanation: 'Subtract 5: −2x = 6, then divide by −2: x = −3.' },
      { answer: '8', misconception: 'Added 5 instead of subtracting.', conceptId: 'c_bal', explanation: 'Subtract 5 from both sides: −2x = 6, so x = −3.' },
    ],
    explanation: 'Subtract 5: −2x = 6, divide by −2: x = −3.',
    difficulty: 3,
  },
  {
    id: 'q_lin_4',
    conceptId: 'c_lin',
    chapterId: 'ch_linear',
    prompt: 'Solve x/4 + 2 = 5.',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '0.75', misconception: 'Did not multiply by the denominator after subtracting.', conceptId: 'c_frac', explanation: 'Subtract 2: x/4 = 3, then multiply both sides by 4: x = 12.' },
      { answer: '3/4', misconception: 'Did not multiply by the denominator after subtracting.', conceptId: 'c_frac', explanation: 'x/4 = 3, so x = 3 × 4 = 12.' },
    ],
    explanation: 'Subtract 2: x/4 = 3, then multiply by 4: x = 12.',
    difficulty: 3,
  },

  // c_multistep
  {
    id: 'q_ms_1',
    conceptId: 'c_multistep',
    chapterId: 'ch_linear',
    prompt: 'Solve 4x − 3 = 2x + 7.',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '2', misconception: 'Divided before collecting the variable terms.', conceptId: 'c_multistep', explanation: 'Subtract 2x: 2x − 3 = 7, add 3: 2x = 10, so x = 5.' },
      { answer: '1.67', misconception: 'Subtracted the variable terms on the wrong side and lost a sign.', conceptId: 'c_multistep', explanation: 'Collect x on one side: 2x − 3 = 7, giving x = 5.' },
    ],
    explanation: 'Subtract 2x: 2x − 3 = 7, so 2x = 10 and x = 5.',
    difficulty: 3,
  },
  {
    id: 'q_ms_2',
    conceptId: 'c_multistep',
    chapterId: 'ch_linear',
    prompt: 'Solve 3(x − 1) = x + 5.',
    answerSpec: { type: 'numeric', value: 4 },
    misconceptions: [
      { answer: '2', misconception: 'Collected terms without expanding the bracket first.', conceptId: 'c_dist', explanation: 'Expand: 3x − 3 = x + 5, so 2x = 8 and x = 4.' },
      { answer: '3', misconception: 'Made a sign error moving the constant.', conceptId: 'c_multistep', explanation: '3x − 3 = x + 5 → 2x = 8 → x = 4.' },
    ],
    explanation: 'Expand: 3x − 3 = x + 5 → 2x = 8 → x = 4.',
    difficulty: 3,
  },

  // c_word
  {
    id: 'q_word_1',
    conceptId: 'c_word',
    chapterId: 'ch_linear',
    prompt: 'The sum of three consecutive integers is 48. What is the smallest integer?',
    answerSpec: { type: 'numeric', value: 15 },
    misconceptions: [
      { answer: '16', misconception: 'Answered with the middle integer instead of the smallest.', conceptId: 'c_word', explanation: 'The integers are 15, 16 and 17, so the smallest is 15.' },
      { answer: '14', misconception: 'Set up consecutive integers incorrectly.', conceptId: 'c_word', explanation: 'x + (x+1) + (x+2) = 48 gives 3x = 45, so x = 15.' },
    ],
    explanation: 'Let the integers be x, x+1, x+2. Then 3x + 3 = 48 → x = 15.',
    difficulty: 3,
  },
  {
    id: 'q_word_2',
    conceptId: 'c_word',
    chapterId: 'ch_linear',
    prompt: 'A number multiplied by 4, then 7 subtracted, gives 25. Find the number.',
    answerSpec: { type: 'numeric', value: 8 },
    misconceptions: [
      { answer: '4.5', misconception: 'Undid the operations in the wrong order.', conceptId: 'c_word', explanation: '4x − 7 = 25, so add 7 first: 4x = 32 and x = 8.' },
      { answer: '18', misconception: 'Stopped before dividing by the multiplier.', conceptId: 'c_word', explanation: 'After adding 7 you have 4x = 32, so divide by 4 to get x = 8.' },
    ],
    explanation: '4x − 7 = 25 → 4x = 32 → x = 8.',
    difficulty: 3,
  },

  // c_verify
  {
    id: 'q_ver_1',
    conceptId: 'c_verify',
    chapterId: 'ch_linear',
    prompt: 'Is x = 5 a solution of 2x + 3 = 13? Enter 1 for yes and 0 for no.',
    answerSpec: { type: 'numeric', value: 1 },
    misconceptions: [
      { answer: '0', misconception: 'Compared the value without substituting properly.', conceptId: 'c_verify', explanation: '2(5) + 3 = 13, which matches the right side, so x = 5 works.' },
    ],
    explanation: '2(5) + 3 = 13, so x = 5 is a solution.',
    difficulty: 2,
  },
  {
    id: 'q_ver_2',
    conceptId: 'c_verify',
    chapterId: 'ch_linear',
    prompt: 'Does x = 4 satisfy 3x − 5 = 7? Enter 1 for yes and 0 for no.',
    answerSpec: { type: 'numeric', value: 1 },
    misconceptions: [
      { answer: '0', misconception: 'Checked only one side of the equation instead of comparing both.', conceptId: 'c_verify', explanation: 'Left side: 3(4) − 5 = 7, which equals the right side, so x = 4 works.' },
    ],
    explanation: '3(4) − 5 = 7, matching the right side, so x = 4 is a solution.',
    difficulty: 2,
  },

  // ---- rational numbers ----
  {
    id: 'q_rat_1',
    conceptId: 'r_equiv',
    chapterId: 'ch_rational',
    prompt: 'Write 18/24 in simplest form.',
    answerSpec: { type: 'fraction', num: 3, den: 4 },
    // Any equivalent fraction is accepted (9/12 is the same value), so "not in
    // simplest form" cannot be detected as a misconception here.
    misconceptions: [],
    explanation: 'The HCF of 18 and 24 is 6, so 18/24 = 3/4.',
    difficulty: 1,
  },
  {
    id: 'q_rat_2',
    conceptId: 'r_equiv',
    chapterId: 'ch_rational',
    prompt: 'Fill in the blank: 3/5 = ?/20',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '15', misconception: 'Added the same amount instead of multiplying both parts.', conceptId: 'r_equiv', explanation: 'The denominator was multiplied by 4, so the numerator is 3 × 4 = 12.' },
    ],
    explanation: '20 ÷ 5 = 4, so multiply the numerator by 4: 12.',
    difficulty: 2,
  },
  {
    id: 'q_rat_3',
    conceptId: 'r_line',
    chapterId: 'ch_rational',
    prompt: 'Which number is greater: −1/2 or −3/5?',
    options: [
      { id: 'a', label: '−1/2' },
      { id: 'b', label: '−3/5' },
      { id: 'c', label: 'They are equal' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Compared negative fractions by the size of the denominator.', conceptId: 'c_neg', explanation: '−1/2 = −0.5 is greater than −3/5 = −0.6.' },
    ],
    explanation: '−1/2 = −0.5 and −3/5 = −0.6, so −1/2 is greater.',
    difficulty: 2,
  },
  {
    id: 'q_rat_4',
    conceptId: 'r_line',
    chapterId: 'ch_rational',
    prompt: 'Which fraction lies between 1/3 and 1/2?',
    options: [
      { id: 'a', label: '1/6' },
      { id: 'b', label: '2/5' },
      { id: 'c', label: '4/5' },
    ],
    answerSpec: { type: 'choice', correctId: 'b' },
    misconceptions: [
      { answer: 'a', misconception: 'Chose a fraction smaller than both bounds.', conceptId: 'r_line', explanation: '1/6 = 0.17, below 1/3 = 0.33. 2/5 = 0.4 lies in between.' },
      { answer: 'c', misconception: 'Chose a fraction larger than both bounds.', conceptId: 'r_line', explanation: '4/5 = 0.8, above 1/2 = 0.5. 2/5 = 0.4 lies in between.' },
    ],
    explanation: '1/3 ≈ 0.33, 1/2 = 0.5 and 2/5 = 0.4, so 2/5 is between them.',
    difficulty: 2,
  },
  {
    id: 'q_rat_5',
    conceptId: 'r_addsub',
    chapterId: 'ch_rational',
    prompt: 'Compute −3/4 + 1/2. Give the answer as a fraction.',
    answerSpec: { type: 'fraction', num: -1, den: 4 },
    misconceptions: [
      { answer: '-2/6', misconception: 'Added numerators and denominators separately.', conceptId: 'r_equiv', explanation: 'Use a common denominator: −3/4 + 2/4 = −1/4.' },
      { answer: '1/4', misconception: 'Lost the negative sign while adding.', conceptId: 'c_neg', explanation: '−3/4 + 2/4 = −1/4: the negative term is larger in size.' },
    ],
    explanation: '1/2 = 2/4, so −3/4 + 2/4 = −1/4.',
    difficulty: 2,
  },
  {
    id: 'q_rat_6',
    conceptId: 'r_addsub',
    chapterId: 'ch_rational',
    prompt: 'Compute 2/3 − (−1/6). Give the answer as a fraction.',
    answerSpec: { type: 'fraction', num: 5, den: 6 },
    misconceptions: [
      { answer: '1/2', misconception: 'Treated subtracting a negative as subtracting.', conceptId: 'c_neg', explanation: '2/3 + 1/6 = 4/6 + 1/6 = 5/6.' },
      { answer: '1/6', misconception: 'Made a sign error in the numerators.', conceptId: 'r_addsub', explanation: '4/6 + 1/6 = 5/6.' },
    ],
    explanation: 'Subtracting a negative adds: 4/6 + 1/6 = 5/6.',
    difficulty: 3,
  },
  {
    id: 'q_rat_7',
    conceptId: 'r_muldiv',
    chapterId: 'ch_rational',
    prompt: 'Compute (−2/5) × (15/8). Give the answer as a fraction.',
    answerSpec: { type: 'fraction', num: -3, den: 4 },
    misconceptions: [
      { answer: '3/4', misconception: 'Dropped the negative sign in the product.', conceptId: 'c_neg', explanation: 'A negative times a positive is negative: −30/40 = −3/4.' },
    ],
    explanation: 'Multiply across: −30/40 = −3/4.',
    difficulty: 3,
  },
  {
    id: 'q_rat_8',
    conceptId: 'r_muldiv',
    chapterId: 'ch_rational',
    prompt: 'Compute (3/4) ÷ (9/8). Give the answer as a fraction.',
    answerSpec: { type: 'fraction', num: 2, den: 3 },
    misconceptions: [
      { answer: '27/32', misconception: 'Multiplied instead of using the reciprocal.', conceptId: 'r_muldiv', explanation: 'Divide by multiplying by 8/9: 24/36 = 2/3.' },
      { answer: '3/2', misconception: 'Flipped the wrong fraction.', conceptId: 'r_muldiv', explanation: 'Flip the divisor: 3/4 × 8/9 = 2/3.' },
    ],
    explanation: '3/4 × 8/9 = 24/36 = 2/3.',
    difficulty: 3,
  },
  {
    id: 'q_rat_9',
    conceptId: 'r_decimal',
    chapterId: 'ch_rational',
    prompt: 'Write 0.125 as a fraction in simplest form.',
    answerSpec: { type: 'fraction', num: 1, den: 8 },
    misconceptions: [
      { answer: '125/100', misconception: 'Used the wrong power of ten for the decimal places.', conceptId: 'r_decimal', explanation: '0.125 has three decimal places, so it is 125/1000 = 1/8.' },
      { answer: '1/4', misconception: 'Misread the place value of the final digit.', conceptId: 'r_decimal', explanation: '0.125 = 125/1000 = 1/8.' },
    ],
    explanation: '0.125 = 125/1000, which simplifies to 1/8.',
    difficulty: 2,
  },
  {
    id: 'q_rat_10',
    conceptId: 'r_decimal',
    chapterId: 'ch_rational',
    prompt: 'Write 7/20 as a decimal.',
    answerSpec: { type: 'numeric', value: 0.35 },
    misconceptions: [
      { answer: '0.27', misconception: 'Divided the denominator by the numerator.', conceptId: 'r_decimal', explanation: '7 ÷ 20 = 0.35.' },
      { answer: '0.720', misconception: 'Wrote the digits of the fraction as digits of the decimal.', conceptId: 'r_decimal', explanation: 'A fraction is a division: 7 ÷ 20 = 0.35.' },
    ],
    explanation: '7 ÷ 20 = 0.35.',
    difficulty: 2,
  },
  // ---- fractions & decimals (Class 6) ----
  {
    id: 'q_fd_1',
    conceptId: 'fd_place',
    chapterId: 'ch_fracdec',
    prompt: 'Which number is greater: 0.7 or 0.65?',
    options: [
      { id: 'a', label: '0.7' },
      { id: 'b', label: '0.65' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Compared the number of digits instead of the place values.', conceptId: 'fd_place', explanation: 'Write 0.7 as 0.70: seven tenths is more than six tenths, so 0.7 is greater.' },
    ],
    explanation: '0.7 = 0.70, and 0.70 > 0.65.',
    difficulty: 1,
  },
  {
    id: 'q_fd_2',
    conceptId: 'fd_place',
    chapterId: 'ch_fracdec',
    prompt: 'Write 0.4 as a fraction in simplest form.',
    answerSpec: { type: 'fraction', num: 2, den: 5 },
    misconceptions: [
      { answer: '1/4', misconception: 'Read the digit as a fraction of 100 instead of 10.', conceptId: 'fd_place', explanation: '0.4 is four tenths, so 4/10 = 2/5.' },
      { answer: '4', misconception: 'Wrote the digit as a whole number instead of a fraction.', conceptId: 'fd_place', explanation: '0.4 is four tenths, not four: 4/10 = 2/5.' },
    ],
    explanation: '0.4 is four tenths: 4/10 = 2/5.',
    difficulty: 2,
  },
  {
    id: 'q_fd_3',
    conceptId: 'fd_decadd',
    chapterId: 'ch_fracdec',
    prompt: 'What is 0.7 + 0.45?',
    help: 'Write 0.7 as 0.70 first.',
    answerSpec: { type: 'numeric', value: 1.15 },
    misconceptions: [
      { answer: '0.52', misconception: 'Added the digits without aligning the place values.', conceptId: 'fd_decadd', explanation: 'Align the points: 0.70 + 0.45 = 1.15.' },
    ],
    explanation: '0.70 + 0.45 = 1.15.',
    difficulty: 2,
  },
  {
    id: 'q_fd_4',
    conceptId: 'fd_decadd',
    chapterId: 'ch_fracdec',
    prompt: 'What is 3.2 − 0.75?',
    answerSpec: { type: 'numeric', value: 2.45 },
    misconceptions: [
      { answer: '2.55', misconception: 'Borrowed incorrectly because the places were not aligned.', conceptId: 'fd_decadd', explanation: 'Use 3.20 − 0.75 = 2.45 so tenths and hundredths line up.' },
      { answer: '2.5', misconception: 'Ignored the hundredths place in the second number.', conceptId: 'fd_decadd', explanation: '0.75 has a hundredths digit: 3.20 − 0.75 = 2.45.' },
    ],
    explanation: '3.20 − 0.75 = 2.45.',
    difficulty: 2,
  },
  {
    id: 'q_fd_5',
    conceptId: 'fd_fracqty',
    chapterId: 'ch_fracdec',
    prompt: 'What is 3/4 of 20?',
    answerSpec: { type: 'numeric', value: 15 },
    misconceptions: [
      { answer: '60', misconception: 'Multiplied by the numerator without dividing by the denominator.', conceptId: 'fd_fracqty', explanation: 'Divide first: 20 ÷ 4 = 5, then take three parts: 5 × 3 = 15.' },
      { answer: '5', misconception: 'Found one quarter instead of three quarters.', conceptId: 'fd_fracqty', explanation: '20 ÷ 4 = 5 is one quarter, so three quarters is 15.' },
    ],
    explanation: '20 ÷ 4 = 5, then 5 × 3 = 15.',
    difficulty: 1,
  },
  {
    id: 'q_fd_6',
    conceptId: 'fd_fracqty',
    chapterId: 'ch_fracdec',
    prompt: 'What is 2/5 of 30?',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '75', misconception: 'Multiplied by the denominator and divided by the numerator, flipping the fraction.', conceptId: 'fd_fracqty', explanation: '2/5 of 30 = (30 ÷ 5) × 2 = 12.' },
    ],
    explanation: '30 ÷ 5 = 6, then 6 × 2 = 12.',
    difficulty: 2,
  },
  {
    id: 'q_fd_7',
    conceptId: 'fd_decmul',
    chapterId: 'ch_fracdec',
    prompt: 'What is 0.6 × 0.4?',
    help: 'Multiply 6 × 4 first, then count decimal places.',
    answerSpec: { type: 'numeric', value: 0.24 },
    misconceptions: [
      { answer: '2.4', misconception: 'Placed the decimal point one place too far to the right.', conceptId: 'fd_decmul', explanation: 'There are two decimal places in total, so 24 becomes 0.24.' },
      { answer: '0.024', misconception: 'Counted one decimal place too many.', conceptId: 'fd_decmul', explanation: '0.6 and 0.4 give one decimal place each: 0.24.' },
    ],
    explanation: '6 × 4 = 24, with two decimal places: 0.24.',
    difficulty: 2,
  },
  {
    id: 'q_fd_8',
    conceptId: 'fd_decmul',
    chapterId: 'ch_fracdec',
    prompt: 'What is 4.8 ÷ 0.6?',
    answerSpec: { type: 'numeric', value: 8 },
    misconceptions: [
      { answer: '0.8', misconception: 'Divided the digits but misplaced the decimal point.', conceptId: 'fd_decmul', explanation: 'Scale both by 10: 48 ÷ 6 = 8.' },
      { answer: '2.88', misconception: 'Multiplied instead of dividing.', conceptId: 'fd_decmul', explanation: 'This is a division: 4.8 ÷ 0.6 = 8.' },
    ],
    explanation: 'Multiply both numbers by 10: 48 ÷ 6 = 8.',
    difficulty: 3,
  },
  {
    id: 'q_fd_9',
    conceptId: 'fd_decmul',
    chapterId: 'ch_fracdec',
    prompt: 'What is 1.25 × 4?',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '500', misconception: 'Ignored the decimal place value in the product.', conceptId: 'fd_decmul', explanation: '125 × 4 = 500, and two decimal places give 5.00, so the answer is 5.' },
      { answer: '0.5', misconception: 'Counted too many decimal places.', conceptId: 'fd_decmul', explanation: '1.25 has two decimal places, so 500 becomes 5.00.' },
    ],
    explanation: '125 × 4 = 500, with two decimal places: 5.00 = 5.',
    difficulty: 3,
  },
  {
    id: 'q_fd_10',
    conceptId: 'fd_context',
    chapterId: 'ch_fracdec',
    prompt: 'A ribbon is 2.5 m long. You cut off 0.75 m. How many metres remain?',
    answerSpec: { type: 'numeric', value: 1.75 },
    misconceptions: [
      { answer: '1.25', misconception: 'Borrowed incorrectly when subtracting across the decimal point.', conceptId: 'fd_context', explanation: '2.50 − 0.75 = 1.75.' },
      { answer: '3.25', misconception: 'Added the lengths instead of subtracting.', conceptId: 'fd_context', explanation: 'Cutting off a piece means subtracting: 2.50 − 0.75 = 1.75.' },
    ],
    explanation: '2.50 − 0.75 = 1.75 m.',
    difficulty: 2,
  },
  {
    id: 'q_fd_11',
    conceptId: 'fd_context',
    chapterId: 'ch_fracdec',
    prompt: 'A recipe needs 3/4 cup of milk for one batch. How many cups for 2 batches? Give a fraction.',
    answerSpec: { type: 'fraction', num: 3, den: 2 },
    misconceptions: [
      { answer: '6/8', misconception: 'Multiplied both the numerator and the denominator by 2.', conceptId: 'r_equiv', explanation: 'Multiply the fraction by the number of batches: 3/4 × 2 = 6/4 = 3/2.' },
      { answer: '5/4', misconception: 'Added the fractions instead of multiplying by the number of batches.', conceptId: 'fd_context', explanation: 'Two batches means 3/4 + 3/4 = 6/4 = 3/2.' },
    ],
    explanation: '3/4 × 2 = 6/4 = 3/2 cups.',
    difficulty: 3,
  },

  // ---- simple equations (Class 7) ----
  {
    id: 'q_se_1',
    conceptId: 'se_meaning',
    chapterId: 'ch_simple_eq',
    prompt: 'Which equation means “a number plus 6 is 14”?',
    options: [
      { id: 'a', label: 'x + 6 = 14' },
      { id: 'b', label: '6x = 14' },
      { id: 'c', label: 'x − 6 = 14' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Read “plus” as multiplication.', conceptId: 'se_meaning', explanation: '“Plus 6” adds 6, so the equation is x + 6 = 14.' },
      { answer: 'c', misconception: 'Reversed the sign of the constant.', conceptId: 'se_meaning', explanation: 'The sentence says plus 6, so x + 6 = 14.' },
    ],
    explanation: 'A number x with 6 added is 14: x + 6 = 14.',
    difficulty: 1,
  },
  {
    id: 'q_se_2',
    conceptId: 'se_meaning',
    chapterId: 'ch_simple_eq',
    prompt: 'Which value makes x − 3 = 9 true?',
    options: [
      { id: 'a', label: '6' },
      { id: 'b', label: '12' },
      { id: 'c', label: '3' },
    ],
    answerSpec: { type: 'choice', correctId: 'b' },
    misconceptions: [
      { answer: 'a', misconception: 'Subtracted 3 from 9 instead of adding it.', conceptId: 'se_meaning', explanation: '12 − 3 = 9, so x = 12.' },
      { answer: 'c', misconception: 'Used the constant in the equation as the answer.', conceptId: 'se_meaning', explanation: 'Substitute 3: 3 − 3 = 0, not 9. x must be 12.' },
    ],
    explanation: '12 − 3 = 9, so x = 12.',
    difficulty: 1,
  },
  {
    id: 'q_se_3',
    conceptId: 'se_transpose',
    chapterId: 'ch_simple_eq',
    prompt: 'In 5x + 2 = 17, what is the first step?',
    options: [
      { id: 'a', label: 'Subtract 2 from both sides' },
      { id: 'b', label: 'Divide both sides by 5' },
      { id: 'c', label: 'Add 2 to both sides' },
    ],
    answerSpec: { type: 'choice', correctId: 'a' },
    misconceptions: [
      { answer: 'b', misconception: 'Divided before undoing the addition.', conceptId: 'se_transpose', explanation: 'Remove the +2 first: 5x = 15, then divide by 5.' },
      { answer: 'c', misconception: 'Used the same operation instead of its inverse.', conceptId: 'se_transpose', explanation: 'The +2 is undone by subtracting 2 from both sides.' },
    ],
    explanation: 'Subtract 2 from both sides: 5x = 15.',
    difficulty: 1,
  },
  {
    id: 'q_se_4',
    conceptId: 'se_transpose',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve y/4 = 9.',
    answerSpec: { type: 'numeric', value: 36 },
    misconceptions: [
      { answer: '2.25', misconception: 'Divided by 4 instead of multiplying by 4.', conceptId: 'se_transpose', explanation: 'y is divided by 4, so multiply both sides by 4: y = 36.' },
    ],
    explanation: 'Multiply both sides by 4: y = 36.',
    difficulty: 2,
  },
  {
    id: 'q_se_5',
    conceptId: 'se_solve',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve 4x + 3 = 23.',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '6.5', misconception: 'Added the constant instead of subtracting it before dividing.', conceptId: 'se_solve', explanation: 'Subtract 3: 4x = 20, then divide by 4: x = 5.' },
      { answer: '5.75', misconception: 'Divided by 4 before removing the constant.', conceptId: 'se_solve', explanation: 'Undo the +3 first: 4x = 20, so x = 5.' },
    ],
    explanation: 'Subtract 3: 4x = 20, divide by 4: x = 5.',
    difficulty: 2,
  },
  {
    id: 'q_se_6',
    conceptId: 'se_solve',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve 7 − 2x = 1.',
    answerSpec: { type: 'numeric', value: 3 },
    misconceptions: [
      { answer: '-3', misconception: 'Lost a sign when dividing by a negative number.', conceptId: 'se_solve', explanation: 'Subtract 7: −2x = −6, then divide by −2: x = 3.' },
      { answer: '4', misconception: 'Added 7 instead of subtracting it.', conceptId: 'se_solve', explanation: 'Subtract 7 from both sides: −2x = −6, so x = 3.' },
    ],
    explanation: '−2x = −6, so x = 3.',
    difficulty: 3,
  },
  {
    id: 'q_se_7',
    conceptId: 'se_solve',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve x/2 + 5 = 11.',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '3', misconception: 'Divided by the denominator instead of multiplying.', conceptId: 'se_solve', explanation: 'Subtract 5: x/2 = 6, then multiply both sides by 2: x = 12.' },
      { answer: '17', misconception: 'Added 5 instead of subtracting it.', conceptId: 'se_solve', explanation: 'Subtract 5: x/2 = 6, so x = 12.' },
    ],
    explanation: 'x/2 = 6, so x = 12.',
    difficulty: 3,
  },
  {
    id: 'q_se_8',
    conceptId: 'se_brackets',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve 3(x + 2) = 21.',
    help: 'Divide both sides by 3 or expand the bracket.',
    answerSpec: { type: 'numeric', value: 5 },
    misconceptions: [
      { answer: '9', misconception: 'Multiplied only the x term inside the bracket.', conceptId: 'se_brackets', explanation: 'Divide by 3: x + 2 = 7, so x = 5.' },
      { answer: '19', misconception: 'Subtracted 2 instead of dividing by 3 first.', conceptId: 'se_brackets', explanation: 'The bracket is multiplied by 3, so divide both sides by 3 first.' },
    ],
    explanation: 'Divide by 3: x + 2 = 7, so x = 5.',
    difficulty: 2,
  },
  {
    id: 'q_se_9',
    conceptId: 'se_brackets',
    chapterId: 'ch_simple_eq',
    prompt: 'Solve 2(x − 4) = 10.',
    answerSpec: { type: 'numeric', value: 9 },
    misconceptions: [
      { answer: '1', misconception: 'Subtracted 4 instead of adding it after dividing.', conceptId: 'se_brackets', explanation: 'Divide by 2: x − 4 = 5, then add 4: x = 9.' },
      { answer: '7', misconception: 'Ignored the sign inside the bracket.', conceptId: 'se_brackets', explanation: 'x − 4 = 5 gives x = 9.' },
    ],
    explanation: 'Divide by 2: x − 4 = 5, so x = 9.',
    difficulty: 3,
  },
  {
    id: 'q_se_10',
    conceptId: 'se_word',
    chapterId: 'ch_simple_eq',
    prompt: 'A number is tripled, then decreased by 7, giving 20. Find the number.',
    answerSpec: { type: 'numeric', value: 9 },
    misconceptions: [
      { answer: '13/3', misconception: 'Undid the operations in the wrong order.', conceptId: 'se_word', explanation: '3x − 7 = 20, so add 7 first: 3x = 27 and x = 9.' },
      { answer: '4', misconception: 'Subtracted 7 from 20 then divided by 3 after adding instead of subtracting.', conceptId: 'se_word', explanation: '3x = 27, so x = 9.' },
    ],
    explanation: '3x − 7 = 20 → 3x = 27 → x = 9.',
    difficulty: 3,
  },
  {
    id: 'q_se_11',
    conceptId: 'se_word',
    chapterId: 'ch_simple_eq',
    prompt: 'The sum of two consecutive integers is 25. What is the smaller integer?',
    answerSpec: { type: 'numeric', value: 12 },
    misconceptions: [
      { answer: '13', misconception: 'Answered with the larger integer instead of the smaller.', conceptId: 'se_word', explanation: 'The integers are 12 and 13, so the smaller is 12.' },
      { answer: '11', misconception: 'Set up consecutive integers with a gap of 2.', conceptId: 'se_word', explanation: 'x + (x + 1) = 25 gives 2x = 24, so x = 12.' },
    ],
    explanation: 'x + (x + 1) = 25 → 2x = 24 → x = 12.',
    difficulty: 3,
  },
];

// The AP SCERT Class 10 track lives in its own module; append it here so the
// lookup tables below, the seed and every screen see one combined curriculum.
CHAPTERS.push(...CHAPTERS_AP10);
CONCEPTS.push(...CONCEPTS_AP10);
QUESTIONS.push(...QUESTIONS_AP10);

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
export const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
export const QUESTIONS_BY_CONCEPT: Record<string, SeedQuestion[]> = {};
for (const q of QUESTIONS) {
  (QUESTIONS_BY_CONCEPT[q.conceptId] ??= []).push(q);
}

/** Concepts directly assessed for a chapter, ordered from current chapter outward. */
export function chapterConcepts(chapterId: string): SeedConcept[] {
  return CONCEPTS.filter((c) => c.chapterId === chapterId).sort((a, b) => a.position - b.position);
}

/** The chapter a student joins by default for their class level. */
export const CLASS_CHAPTERS: Record<number, string> = {
  6: 'ch_fracdec',
  7: 'ch_simple_eq',
  8: 'ch_linear',
  // Class 10 follows the AP SCERT SSC syllabus, which opens with Real Numbers.
  10: 'ch10_real',
};

export function defaultChapterForClass(classLevel: number): string {
  return CLASS_CHAPTERS[classLevel] ?? DEMO.chapterId;
}

export const DEMO = {
  studentEmail: 'aarav@personallearn.demo',
  teacherEmail: 'meera@personallearn.demo',
  parentEmail: 'parent@personallearn.demo',
  password: 'Demo@2026',
  studentName: 'Aarav Sharma',
  chapterId: 'ch_linear',
  classId: 'cls_8b',
  className: 'Class 8B · Mathematics',
  joinCode: 'PL8B-MATH',
};
