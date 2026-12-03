import type { LessonBody } from '../shared/types.ts';
import type { SeedChapter, SeedConcept } from './curriculum.ts';

// ---------------------------------------------------------------------------
// AP SCERT Class 10 Mathematics (Andhra Pradesh Board, SSC syllabus).
//
// The fourteen chapters follow the printed AP textbook order:
// Real Numbers, Sets, Polynomials, Pair of Linear Equations in Two Variables,
// Quadratic Equations, Progressions, Coordinate Geometry, Similar Triangles,
// Tangents and Secants to a Circle, Mensuration, Trigonometry, Applications of
// Trigonometry, Probability and Statistics.
//
// Each chapter carries two concepts: the bridge skill the chapter depends on,
// and the chapter's graded skill (its goal concept). Every answer is checked by
// worker/answer-check.ts, so nothing here relies on a language model.
// ---------------------------------------------------------------------------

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

export const CHAPTERS_AP10: SeedChapter[] = [
  {
    id: 'ch10_real',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Real Numbers',
    slug: 'ap10-real-numbers',
    description: "Euclid's division algorithm, the fundamental theorem of arithmetic, HCF and LCM, and irrational numbers.",
    position: 1,
    goalConceptId: 't10_real_fta',
  },
  {
    id: 'ch10_sets',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Sets',
    slug: 'ap10-sets',
    description: 'Roster and set-builder form, subsets, union, intersection, difference and Venn-diagram counting.',
    position: 2,
    goalConceptId: 't10_sets_ops',
  },
  {
    id: 'ch10_poly',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Polynomials',
    slug: 'ap10-polynomials',
    description: 'Zeroes of a polynomial, remainder and factor ideas, and the link between zeroes and coefficients.',
    position: 3,
    goalConceptId: 't10_poly_coeff',
  },
  {
    id: 'ch10_lin2',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Pair of Linear Equations in Two Variables',
    slug: 'ap10-pair-linear-equations',
    description: 'Graphical and algebraic solutions, consistency, and the ratio test for one, none or infinitely many solutions.',
    position: 4,
    goalConceptId: 't10_lin2_solve',
  },
  {
    id: 'ch10_quad',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Quadratic Equations',
    slug: 'ap10-quadratic-equations',
    description: 'Solving by factorisation and by the quadratic formula, the discriminant, and the nature of roots.',
    position: 5,
    goalConceptId: 't10_quad_formula',
  },
  {
    id: 'ch10_prog',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Progressions',
    slug: 'ap10-progressions',
    description: 'Arithmetic progressions: the nth term, which term a value is, and the sum of the first n terms.',
    position: 6,
    goalConceptId: 't10_prog_sum',
  },
  {
    id: 'ch10_coord',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Coordinate Geometry',
    slug: 'ap10-coordinate-geometry',
    description: 'Distance formula, section formula, midpoint and the area of a triangle from its vertices.',
    position: 7,
    goalConceptId: 't10_coord_section',
  },
  {
    id: 'ch10_sim',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Similar Triangles',
    slug: 'ap10-similar-triangles',
    description: 'Basic proportionality theorem, the criteria for similarity, ratio of areas and the Pythagoras relation.',
    position: 8,
    goalConceptId: 't10_sim_criteria',
  },
  {
    id: 'ch10_circle',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Tangents and Secants to a Circle',
    slug: 'ap10-tangents-secants',
    description: 'The tangent-radius theorem, equal tangents from an external point, and tangent length calculations.',
    position: 9,
    goalConceptId: 't10_circle_secant',
  },
  {
    id: 'ch10_mens',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Mensuration',
    slug: 'ap10-mensuration',
    description: 'Surface areas and volumes of cylinders, cones, spheres and the frustum of a cone.',
    position: 10,
    goalConceptId: 't10_mens_vol',
  },
  {
    id: 'ch10_trig',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Trigonometry',
    slug: 'ap10-trigonometry',
    description: 'The six trigonometric ratios, standard-angle values and the Pythagorean identities.',
    position: 11,
    goalConceptId: 't10_trig_ident',
  },
  {
    id: 'ch10_trigapp',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Applications of Trigonometry',
    slug: 'ap10-applications-trigonometry',
    description: 'Angles of elevation and depression, and heights-and-distances problems solved with right triangles.',
    position: 12,
    goalConceptId: 't10_trigapp_heights',
  },
  {
    id: 'ch10_prob',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Probability',
    slug: 'ap10-probability',
    description: 'Theoretical and experimental probability, complementary events, and probability with dice, cards and bags.',
    position: 13,
    goalConceptId: 't10_prob_events',
  },
  {
    id: 'ch10_stats',
    subjectId: 'sub_math',
    classLevel: 10,
    name: 'Statistics',
    slug: 'ap10-statistics',
    description: 'Mean, median and mode of grouped and ungrouped data, and the empirical relation between them.',
    position: 14,
    goalConceptId: 't10_stats_median',
  },
];

export const CONCEPTS_AP10: SeedConcept[] = [
  // ------------------------------ 1. Real Numbers ------------------------------
  {
    id: 't10_real_euclid',
    chapterId: 'ch10_real',
    name: "Euclid's Division Algorithm",
    classLevel: 10,
    stage: 'bridge',
    summary: 'Writing a = bq + r and repeating the division until the remainder is zero to find the HCF.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Finding the HCF by repeated division',
      minutes: 8,
      body: L(
        'Euclid’s division lemma says every pair of positive integers can be written as a = bq + r with 0 ≤ r < b. Repeating that division gives the HCF without listing every factor.',
        'Divide, then replace the divisor by the remainder and divide again. The last non-zero remainder is the HCF.',
        [
          ['Write the division', '455 = 130 × 3 + 65. Here a = 455, b = 130, q = 3, r = 65.'],
          ['Repeat with the remainder', '130 = 65 × 2 + 0. The remainder is 0, so the last divisor 65 is the HCF.'],
        ],
        [
          {
            problem: 'Find the HCF of 455 and 130',
            work: ['455 = 130 × 3 + 65', '130 = 65 × 2 + 0', 'Last non-zero remainder is 65'],
            answer: '65',
          },
        ],
        ['The HCF is the last divisor, not the last remainder before zero by accident — always stop when the remainder becomes 0.', 'A non-zero remainder is never the HCF if a further division is still possible.'],
        [
          { prompt: 'Find the HCF of 48 and 18.', answer: '6', explanation: '48 = 18 × 2 + 12; 18 = 12 × 1 + 6; 12 = 6 × 2 + 0.' },
          { prompt: 'In 100 = 36 × 2 + 28, what is the remainder?', answer: '28', explanation: 'The remainder is the part left over after subtracting 72 from 100.' },
        ],
      ),
    },
  },
  {
    id: 't10_real_fta',
    chapterId: 'ch10_real',
    name: 'Fundamental Theorem of Arithmetic and Irrational Numbers',
    classLevel: 10,
    stage: 'current',
    summary: 'Prime factorisation, the HCF × LCM = product rule, and proving that numbers such as √2 are irrational.',
    position: 2,
    prerequisites: ['t10_real_euclid'],
    lesson: {
      title: 'Primes build every number once',
      minutes: 9,
      body: L(
        'Every integer greater than 1 is a product of primes in exactly one way, apart from order. That single fact gives both the HCF and the LCM.',
        'For two positive integers, HCF × LCM = product of the numbers. Irrational numbers are the ones that cannot be written as a fraction of integers.',
        [
          ['HCF and LCM from primes', 'Take the common primes with the smallest powers for the HCF, and all primes with the largest powers for the LCM.'],
          ['Use the product rule', 'If HCF = 9 and LCM = 90 and one number is 18, the other is (9 × 90) ÷ 18 = 45.'],
          ['Spot an irrational number', '√2, √3 and √7 cannot be written as p/q, so their decimal expansions never end or repeat.'],
        ],
        [
          {
            problem: 'The HCF of two numbers is 9 and their LCM is 90. One number is 18. Find the other.',
            work: ['HCF × LCM = 9 × 90 = 810', 'Other number = 810 ÷ 18', '= 45'],
            answer: '45',
          },
          {
            problem: 'Which is irrational: √9, √16, √7 or 0.25?',
            work: ['√9 = 3 and √16 = 4 are integers.', '0.25 = 1/4 is a fraction.', '√7 is not a perfect square.'],
            answer: '√7',
          },
        ],
        ['A perfect square under the root is rational: √49 = 7, not irrational.', 'HCF × LCM equals the product of the two numbers — not the sum, and only for two numbers.'],
        [
          { prompt: 'The HCF of two numbers is 2 and their LCM is 24. One number is 6. Find the other.', answer: '8', explanation: '2 × 24 = 48, and 48 ÷ 6 = 8.' },
          { prompt: 'Is √25 rational or irrational? Enter rational or irrational.', answer: 'rational', explanation: '√25 = 5, which is an integer.' },
        ],
      ),
    },
  },

  // --------------------------------- 2. Sets ---------------------------------
  {
    id: 't10_sets_notation',
    chapterId: 'ch10_sets',
    name: 'Set Notation and Subsets',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Roster and set-builder form, the empty set, and counting the subsets of a finite set.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Writing a set and counting its parts',
      minutes: 7,
      body: L(
        'A set is a collection of distinct objects. We list its elements in braces or describe them with a rule.',
        'A set with n elements has 2ⁿ subsets, because each element is either in or out.',
        [
          ['Roster form', 'The even numbers below 8 are {2, 4, 6}. Order does not matter and repeats are not written twice.'],
          ['Count the subsets', 'A set of 3 elements has 2³ = 8 subsets, including the empty set and the set itself.'],
        ],
        [
          {
            problem: 'How many subsets does the set {a, b, c} have?',
            work: ['Number of elements n = 3', 'Subsets = 2ⁿ = 2³', '= 8'],
            answer: '8',
          },
        ],
        ['Subsets are not the same as elements: 3 elements give 8 subsets, not 3.', 'The empty set is a subset of every set, so it must be counted.'],
        [
          { prompt: 'How many subsets does {1, 2} have?', answer: '4', explanation: '2² = 4: {}, {1}, {2}, {1, 2}.' },
          { prompt: 'Write the set of odd numbers below 6 in roster form. Use commas only, e.g. 2,4', answer: '1,3,5', explanation: 'The odd numbers below 6 are 1, 3 and 5.' },
        ],
      ),
    },
  },
  {
    id: 't10_sets_ops',
    chapterId: 'ch10_sets',
    name: 'Union, Intersection and Venn Diagrams',
    classLevel: 10,
    stage: 'current',
    summary: 'Combining sets with ∪ and ∩, and using n(A ∪ B) = n(A) + n(B) − n(A ∩ B).',
    position: 2,
    prerequisites: ['t10_sets_notation'],
    lesson: {
      title: 'Counting without double-counting',
      minutes: 8,
      body: L(
        'A ∪ B contains everything in either set; A ∩ B contains only the elements in both. The shared elements are counted twice if you simply add the sizes.',
        'n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Subtract the overlap once to correct the double count.',
        [
          ['Union', 'A = {1, 2, 3, 4} and B = {3, 4, 5, 6} give A ∪ B = {1, 2, 3, 4, 5, 6}, so n(A ∪ B) = 6.'],
          ['Intersection', 'The elements in both sets are {3, 4}, so n(A ∩ B) = 2.'],
          ['Use the formula', 'n(A) = 12, n(B) = 8, n(A ∩ B) = 3 gives n(A ∪ B) = 12 + 8 − 3 = 17.'],
        ],
        [
          {
            problem: 'If n(A) = 12, n(B) = 8 and n(A ∩ B) = 3, find n(A ∪ B).',
            work: ['Add the two sizes: 12 + 8 = 20', 'The 3 shared elements were counted twice', '20 − 3 = 17'],
            answer: '17',
          },
        ],
        ['Adding n(A) and n(B) without subtracting the overlap counts shared elements twice.', 'A ∩ B is the overlap; A − B removes the shared elements instead.'],
        [
          { prompt: 'A = {1, 2, 3}, B = {2, 3, 4}. How many elements are in A ∪ B?', answer: '4', explanation: 'The union is {1, 2, 3, 4}.' },
          { prompt: 'If n(A) = 10, n(B) = 6 and n(A ∩ B) = 2, find n(A ∪ B).', answer: '14', explanation: '10 + 6 − 2 = 14.' },
        ],
      ),
    },
  },

  // ------------------------------ 3. Polynomials ------------------------------
  {
    id: 't10_poly_zeroes',
    chapterId: 'ch10_poly',
    name: 'Zeroes of a Polynomial',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Finding the value that makes a polynomial zero, and reading zeroes as the points where the graph meets the x-axis.',
    position: 1,
    prerequisites: ['c_expr'],
    lesson: {
      title: 'A zero makes the polynomial vanish',
      minutes: 7,
      body: L(
        'A zero of p(x) is a number k with p(k) = 0. On the graph, zeroes are exactly the x-intercepts.',
        'Substitute the candidate value and evaluate. If the result is 0, it is a zero.',
        [
          ['Substitute carefully', 'For p(x) = x² − 7x + 10, p(2) = 4 − 14 + 10 = 0, so 2 is a zero.'],
          ['Factor to find them all', 'x² − 5x + 6 = (x − 2)(x − 3), so the zeroes are 2 and 3.'],
        ],
        [
          {
            problem: 'Is x = 2 a zero of p(x) = x² − 7x + 10?',
            work: ['p(2) = 2² − 7(2) + 10', '= 4 − 14 + 10', '= 0'],
            answer: 'Yes',
          },
        ],
        ['A zero makes the whole expression 0, not one of its terms.', 'Forgetting a negative sign when substituting is the usual error: (−2)² is +4.'],
        [
          { prompt: 'Is x = 1 a zero of x² − 4x + 3? Enter yes or no.', answer: 'yes', explanation: '1 − 4 + 3 = 0.' },
          { prompt: 'What are the zeroes of x² − 9? Enter the positive one.', answer: '3', explanation: 'x² − 9 = (x − 3)(x + 3).' },
        ],
      ),
    },
  },
  {
    id: 't10_poly_coeff',
    chapterId: 'ch10_poly',
    name: 'Zeroes and Coefficients',
    classLevel: 10,
    stage: 'current',
    summary: 'Using sum of zeroes = −b/a and product of zeroes = c/a to check and build quadratic polynomials.',
    position: 2,
    prerequisites: ['t10_poly_zeroes'],
    lesson: {
      title: 'Two formulas that link roots and coefficients',
      minutes: 8,
      body: L(
        'For ax² + bx + c, the zeroes tell you the coefficients, and the coefficients tell you the zeroes.',
        'Sum of zeroes = −b/a. Product of zeroes = c/a. A quadratic with zeroes α and β is x² − (α + β)x + αβ.',
        [
          ['Read the coefficients', 'For 2x² − 8x + 6: a = 2, b = −8, c = 6, so the sum of zeroes is 8/2 = 4.'],
          ['Build from zeroes', 'Zeroes 3 and −2 give sum 1 and product −6, so the polynomial is x² − x − 6.'],
        ],
        [
          {
            problem: 'For 2x² − 8x + 6, find the sum of the zeroes.',
            work: ['a = 2, b = −8', 'Sum = −b/a = 8/2', '= 4'],
            answer: '4',
          },
        ],
        ['The sum formula has a minus sign: −b/a, not b/a.', 'Product is c/a, so a leading coefficient other than 1 changes both answers.'],
        [
          { prompt: 'Find the product of the zeroes of x² + 5x + 6.', answer: '6', explanation: 'c/a = 6/1 = 6.' },
          { prompt: 'Find the sum of the zeroes of 3x² − 9x + 6.', answer: '3', explanation: '−b/a = 9/3 = 3.' },
        ],
      ),
    },
  },

  // -------------------- 4. Pair of Linear Equations in Two Variables --------------------
  {
    id: 't10_lin2_graph',
    chapterId: 'ch10_lin2',
    name: 'Graphical Method and Consistency',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Reading a pair of lines as intersecting, parallel or coincident, and the a₁/a₂ = b₁/b₂ = c₁/c₂ test.',
    position: 1,
    prerequisites: ['c_lin'],
    lesson: {
      title: 'Two lines, three possible stories',
      minutes: 8,
      body: L(
        'Each linear equation in two variables is a straight line. A solution is a point on both lines at once.',
        'Compare a₁/a₂, b₁/b₂ and c₁/c₂: all equal means infinitely many solutions, only the first two equal means none, otherwise exactly one.',
        [
          ['One solution', 'x + y = 7 and x − y = 1 meet at a single point, so the pair is consistent.'],
          ['No solution', 'x + y = 5 and x + y = 8 are parallel: the same left side, different constants.'],
          ['Infinitely many', '2x + 3y = 12 and 4x + 6y = 24 are the same line written twice.'],
        ],
        [
          {
            problem: 'How many solutions does the pair 2x + 3y = 12, 4x + 6y = 24 have?',
            work: ['a₁/a₂ = 2/4 = 1/2', 'b₁/b₂ = 3/6 = 1/2', 'c₁/c₂ = 12/24 = 1/2', 'All three ratios are equal'],
            answer: 'Infinitely many',
          },
        ],
        ['Equal a-ratios alone mean parallel lines, not the same line — check c as well.', 'A pair with no solution is inconsistent, not "wrong".'],
        [
          { prompt: 'How many solutions do parallel lines have?', answer: '0', explanation: 'Parallel lines never meet.' },
          { prompt: 'Do x + y = 4 and 2x + 2y = 8 have one, none or infinitely many solutions? Enter one, none or infinitely many.', answer: 'infinitely many', explanation: 'The second equation is the first multiplied by 2.' },
        ],
      ),
    },
  },
  {
    id: 't10_lin2_solve',
    chapterId: 'ch10_lin2',
    name: 'Substitution and Elimination',
    classLevel: 10,
    stage: 'current',
    summary: 'Solving a pair algebraically by substitution or by adding and subtracting the equations.',
    position: 2,
    prerequisites: ['t10_lin2_graph', 'c_lin'],
    lesson: {
      title: 'Remove one variable, then solve',
      minutes: 9,
      body: L(
        'Two equations with two unknowns are solved by getting rid of one unknown, leaving a single-variable equation you already know how to solve.',
        'Substitution replaces one variable using the other equation. Elimination adds or subtracts the equations so one variable cancels.',
        [
          ['Substitution', 'From x − y = 1, x = y + 1. Put that into 2x + y = 8: 2(y + 1) + y = 8, so y = 2 and x = 3.'],
          ['Elimination', 'x + y = 7 and x − y = 1 add to 2x = 8, so x = 4; then y = 3.'],
          ['Check both equations', 'The pair (4, 3) must satisfy x + y = 7 and x − y = 1.'],
        ],
        [
          {
            problem: 'Solve x + y = 7 and x − y = 1. Find x.',
            work: ['Add the equations: 2x = 8', 'x = 4', 'Check: 4 + y = 7 gives y = 3'],
            answer: 'x = 4',
          },
        ],
        ['Finding x is only half the answer — substitute back to get y.', 'When you subtract equations, every term changes sign, including the constant.'],
        [
          { prompt: 'Solve x + y = 10 and x − y = 2. What is x?', answer: '6', explanation: 'Adding gives 2x = 12.' },
          { prompt: 'Solve x + y = 10 and x − y = 2. What is y?', answer: '4', explanation: '6 + y = 10.' },
        ],
      ),
    },
  },

  // --------------------------- 5. Quadratic Equations ---------------------------
  {
    id: 't10_quad_factor',
    chapterId: 'ch10_quad',
    name: 'Solving by Factorisation',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Writing ax² + bx + c as a product of two linear factors and reading the roots from them.',
    position: 1,
    prerequisites: ['c_dist', 'c_expr'],
    lesson: {
      title: 'Split the middle term',
      minutes: 9,
      body: L(
        'If a quadratic factorises, each factor gives one root: the product is zero only when one of the factors is zero.',
        'Find two numbers whose product is ac and whose sum is b, split the middle term, then group.',
        [
          ['Split and group', 'x² − 7x + 12: −3 and −4 multiply to 12 and add to −7, so x² − 3x − 4x + 12 = (x − 3)(x − 4).'],
          ['Read the roots', 'x − 3 = 0 gives x = 3; x − 4 = 0 gives x = 4.'],
        ],
        [
          {
            problem: 'Factorise x² − 7x + 12',
            work: ['ac = 12, b = −7', 'The pair −3, −4 works', 'x² − 3x − 4x + 12 = x(x − 3) − 4(x − 3)', '(x − 3)(x − 4)'],
            answer: '(x − 3)(x − 4)',
          },
        ],
        ['The two numbers must multiply to ac and add to b — not multiply to b.', 'A sign slip inside a factor changes both roots, so expand back to check.'],
        [
          { prompt: 'Factorise x² + 5x + 6. Use the form (x+2)(x+3).', answer: '(x+2)(x+3)', explanation: '2 and 3 multiply to 6 and add to 5.' },
          { prompt: 'Solve (x − 5)(x + 2) = 0. Enter the positive root.', answer: '5', explanation: 'Each factor can be zero.' },
        ],
      ),
    },
  },
  {
    id: 't10_quad_formula',
    chapterId: 'ch10_quad',
    name: 'Quadratic Formula and the Discriminant',
    classLevel: 10,
    stage: 'current',
    summary: 'Using x = (−b ± √(b² − 4ac)) / 2a and reading the nature of the roots from b² − 4ac.',
    position: 2,
    prerequisites: ['t10_quad_factor'],
    lesson: {
      title: 'A formula that always works',
      minutes: 10,
      body: L(
        'Not every quadratic factorises neatly. The quadratic formula solves any of them, and its discriminant tells you what kind of roots to expect.',
        'x = (−b ± √(b² − 4ac)) / 2a. The discriminant D = b² − 4ac: positive gives two distinct real roots, zero gives equal real roots, negative gives no real roots.',
        [
          ['Identify a, b, c', 'For 2x² − 4x + 3: a = 2, b = −4, c = 3.'],
          ['Compute the discriminant', 'D = (−4)² − 4(2)(3) = 16 − 24 = −8, which is negative, so there are no real roots.'],
          ['Substitute into the formula', 'For x² − 5x + 6: D = 25 − 24 = 1, so x = (5 ± 1)/2, giving 3 and 2.'],
        ],
        [
          {
            problem: 'Find the discriminant of 2x² − 4x + 3 = 0.',
            work: ['a = 2, b = −4, c = 3', 'D = b² − 4ac = 16 − 24', '= −8'],
            answer: '−8',
          },
        ],
        ['b² means (−4)² = 16, not −16.', 'D < 0 means no real roots — it does not mean the equation has no solution at all.'],
        [
          { prompt: 'Find the discriminant of x² − 6x + 9.', answer: '0', explanation: '36 − 36 = 0, so the roots are equal.' },
          { prompt: 'If D > 0, how many distinct real roots are there?', answer: '2', explanation: 'A positive discriminant gives two distinct real roots.' },
        ],
      ),
    },
  },

  // ------------------------------ 6. Progressions ------------------------------
  {
    id: 't10_prog_nth',
    chapterId: 'ch10_prog',
    name: 'The nth Term of an AP',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Writing aₙ = a + (n − 1)d and using it to find a term, the common difference, or the position of a value.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'One formula, three questions',
      minutes: 8,
      body: L(
        'In an arithmetic progression each term is the previous term plus a fixed common difference d.',
        'aₙ = a + (n − 1)d, where a is the first term. The multiplier is n − 1 because the first term already has no step added.',
        [
          ['Find a term', 'For 2, 5, 8, …: a = 2, d = 3, so a₁₀ = 2 + 9(3) = 29.'],
          ['Find the position', 'If aₙ = 78 in 3, 8, 13, …: 3 + (n − 1)5 = 78, so n − 1 = 15 and n = 16.'],
        ],
        [
          {
            problem: 'Find the 10th term of the AP 2, 5, 8, …',
            work: ['a = 2, d = 5 − 2 = 3', 'aₙ = a + (n − 1)d', 'a₁₀ = 2 + 9 × 3 = 29'],
            answer: '29',
          },
        ],
        ['Using nd instead of (n − 1)d shifts every answer by one term.', 'The common difference is found by subtracting consecutive terms, not by dividing them.'],
        [
          { prompt: 'Find the 5th term of the AP 3, 7, 11, …', answer: '19', explanation: '3 + 4 × 4 = 19.' },
          { prompt: 'What is the common difference of 10, 7, 4, …?', answer: '-3', explanation: '7 − 10 = −3.' },
        ],
      ),
    },
  },
  {
    id: 't10_prog_sum',
    chapterId: 'ch10_prog',
    name: 'Sum of the First n Terms',
    classLevel: 10,
    stage: 'current',
    summary: 'Using Sₙ = n/2 [2a + (n − 1)d] and Sₙ = n/2 (a + l) to total an arithmetic progression.',
    position: 2,
    prerequisites: ['t10_prog_nth'],
    lesson: {
      title: 'Pair the terms and halve the work',
      minutes: 9,
      body: L(
        'Adding an AP by hand is slow. The sum formula comes from pairing the first and last terms, which always add to the same total.',
        'Sₙ = n/2 [2a + (n − 1)d] when you know a and d; Sₙ = n/2 (a + l) when you know the last term l.',
        [
          ['Use a, d and n', 'For 2, 5, 8, … with n = 10: S₁₀ = 10/2 [4 + 9 × 3] = 5 × 31 = 155.'],
          ['Use the last term', 'For 1 + 2 + … + 20: S₂₀ = 20/2 (1 + 20) = 10 × 21 = 210.'],
        ],
        [
          {
            problem: 'Find the sum of the first 10 terms of the AP 2, 5, 8, …',
            work: ['a = 2, d = 3, n = 10', 'Sₙ = n/2 [2a + (n − 1)d]', 'S₁₀ = 5 [4 + 27] = 5 × 31', '= 155'],
            answer: '155',
          },
        ],
        ['The bracket is [2a + (n − 1)d]; using a instead of 2a halves the total.', 'Multiply by n/2 only once — do not divide the bracket and then divide again.'],
        [
          { prompt: 'Find the sum of the first 10 natural numbers.', answer: '55', explanation: '10/2 × (1 + 10) = 55.' },
          { prompt: 'Find the sum of the first 5 terms of 1, 3, 5, …', answer: '25', explanation: '5/2 [2 + 4 × 2] = 25.' },
        ],
      ),
    },
  },

  // --------------------------- 7. Coordinate Geometry ---------------------------
  {
    id: 't10_coord_dist',
    chapterId: 'ch10_coord',
    name: 'The Distance Formula',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Finding the distance between two points with √((x₂ − x₁)² + (y₂ − y₁)²).',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Pythagoras on the coordinate plane',
      minutes: 8,
      body: L(
        'The distance between two points is the hypotenuse of a right triangle whose legs are the horizontal and vertical gaps.',
        'd = √((x₂ − x₁)² + (y₂ − y₁)²). Squaring removes the sign, so the order of the points does not matter.',
        [
          ['Find the gaps', 'From (0, 0) to (3, 4): the gaps are 3 and 4.'],
          ['Apply the formula', 'd = √(9 + 16) = √25 = 5.'],
          ['Distance from the origin', 'For (x, y) the formula reduces to √(x² + y²).'],
        ],
        [
          {
            problem: 'Find the distance between (0, 0) and (3, 4).',
            work: ['d = √((3 − 0)² + (4 − 0)²)', '= √(9 + 16)', '= √25', '= 5'],
            answer: '5',
          },
        ],
        ['Subtract the coordinates; adding them gives the wrong gaps.', 'Take the square root at the end — √25 = 5, not 25.'],
        [
          { prompt: 'Find the distance between (0, 0) and (6, 8).', answer: '10', explanation: '√(36 + 64) = √100.' },
          { prompt: 'Find the distance between (1, 2) and (1, 6).', answer: '4', explanation: 'The x-gap is 0 and the y-gap is 4.' },
        ],
      ),
    },
  },
  {
    id: 't10_coord_section',
    chapterId: 'ch10_coord',
    name: 'Section Formula and Area of a Triangle',
    classLevel: 10,
    stage: 'current',
    summary: 'Finding the midpoint and the point dividing a segment in a ratio, and the area of a triangle from its vertices.',
    position: 2,
    prerequisites: ['t10_coord_dist'],
    lesson: {
      title: 'Points that divide, and areas that close',
      minutes: 9,
      body: L(
        'The section formula gives the coordinates of a point that divides a segment in a given ratio; the midpoint is the special case 1 : 1.',
        'Midpoint = ((x₁ + x₂)/2, (y₁ + y₂)/2). Area of a triangle = ½|x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|.',
        [
          ['Midpoint', 'For (1, 3) and (5, 7): ((1 + 5)/2, (3 + 7)/2) = (3, 5).'],
          ['Area', 'For (0, 0), (4, 0), (0, 3): ½|0(0 − 3) + 4(3 − 0) + 0(0 − 0)| = ½ × 12 = 6.'],
        ],
        [
          {
            problem: 'Find the area of the triangle with vertices (0, 0), (4, 0) and (0, 3).',
            work: ['It is right-angled at the origin', 'Area = ½ × base × height', '= ½ × 4 × 3'],
            answer: '6',
          },
        ],
        ['The midpoint averages the coordinates; it does not subtract them.', 'Area is always positive: the formula is wrapped in a modulus.'],
        [
          { prompt: 'Find the midpoint of (2, 4) and (6, 8). Enter it as 4,6', answer: '4,6', explanation: '((2+6)/2, (4+8)/2) = (4, 6).' },
          { prompt: 'Find the area of the triangle with vertices (0,0), (6,0) and (0,4).', answer: '12', explanation: '½ × 6 × 4 = 12.' },
        ],
      ),
    },
  },

  // ---------------------------- 8. Similar Triangles ---------------------------
  {
    id: 't10_sim_bpt',
    chapterId: 'ch10_sim',
    name: 'Basic Proportionality Theorem',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Using the Thales relation AD/DB = AE/EC when a line is drawn parallel to one side of a triangle.',
    position: 1,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'A parallel line cuts sides in proportion',
      minutes: 8,
      body: L(
        'In triangle ABC, a line DE parallel to BC cuts AB and AC in the same ratio.',
        'AD/DB = AE/EC. The two parts of each side are proportional, and the whole sides are proportional too: AD/AB = AE/AC.',
        [
          ['Write the ratio', 'AD = 2, DB = 3, AE = 4 gives 2/3 = 4/EC.'],
          ['Solve the proportion', 'Cross-multiply: 2 × EC = 12, so EC = 6.'],
        ],
        [
          {
            problem: 'In triangle ABC, DE ∥ BC with AD = 2 cm, DB = 3 cm and AE = 4 cm. Find EC.',
            work: ['AD/DB = AE/EC', '2/3 = 4/EC', '2 × EC = 12', 'EC = 6'],
            answer: '6 cm',
          },
        ],
        ['The ratio uses the two parts of a side (AD and DB), not the whole side AB.', 'Cross-multiplying the wrong pair inverts the proportion.'],
        [
          { prompt: 'DE ∥ BC, AD = 1, DB = 2, AE = 3. Find EC.', answer: '6', explanation: '1/2 = 3/EC, so EC = 6.' },
          { prompt: 'DE ∥ BC, AD = 3, DB = 6, AE = 4. Find EC.', answer: '8', explanation: '3/6 = 4/EC gives EC = 8.' },
        ],
      ),
    },
  },
  {
    id: 't10_sim_criteria',
    chapterId: 'ch10_sim',
    name: 'Criteria for Similarity and Ratio of Areas',
    classLevel: 10,
    stage: 'current',
    summary: 'Using AA, SSS and SAS similarity, and the result that areas of similar triangles are in the ratio of the squares of the sides.',
    position: 2,
    prerequisites: ['t10_sim_bpt'],
    lesson: {
      title: 'Same shape, scaled size',
      minutes: 9,
      body: L(
        'Similar triangles have equal corresponding angles and proportional corresponding sides. One property forces the other.',
        'Theorem: the ratio of the areas of two similar triangles equals the square of the ratio of any pair of corresponding sides.',
        [
          ['AA is enough', 'Two equal angles force the third, so the triangles are similar.'],
          ['Square the side ratio', 'Sides in the ratio 2 : 3 give areas in the ratio 2² : 3² = 4 : 9.'],
          ['Pythagoras follows', 'In a right triangle, the altitude to the hypotenuse creates similar triangles, which proves a² + b² = c².'],
        ],
        [
          {
            problem: 'Two similar triangles have corresponding sides in the ratio 2 : 3. Find the ratio of their areas.',
            work: ['Areas are in the ratio of the squares of the sides', '2² : 3²'],
            answer: '4 : 9',
          },
        ],
        ['The area ratio is not 2 : 3 — it is squared.', 'Equal areas do not imply similarity, and equal sides do not imply similarity without matching angles.'],
        [
          { prompt: 'Two similar triangles have sides in the ratio 1 : 3. What is the ratio of their areas? Enter it as 1:9', answer: '1:9', explanation: '1² : 3².' },
          { prompt: 'A right triangle has legs 6 and 8. Find the hypotenuse.', answer: '10', explanation: '6² + 8² = 100.' },
        ],
      ),
    },
  },

  // ---------------------- 9. Tangents and Secants to a Circle ----------------------
  {
    id: 't10_circle_tangent',
    chapterId: 'ch10_circle',
    name: 'The Tangent–Radius Theorem',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Recognising that a tangent is perpendicular to the radius at the point of contact, and using that right angle.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'The tangent stands at right angles',
      minutes: 7,
      body: L(
        'A tangent touches the circle at exactly one point. That single point of contact is where the radius meets the tangent.',
        'The tangent is perpendicular to the radius at the point of contact, so every tangent problem contains a right triangle.',
        [
          ['Spot the right angle', 'The angle between OP and the tangent at P is 90°.'],
          ['Use Pythagoras', 'With OT = 13 and radius 5: PT² = 13² − 5² = 144, so PT = 12.'],
        ],
        [
          {
            problem: 'A tangent touches a circle at P and O is the centre. What is the angle between OP and the tangent?',
            work: ['The radius meets the tangent at the point of contact', 'The tangent–radius theorem gives a right angle'],
            answer: '90°',
          },
        ],
        ['The tangent is perpendicular to the radius, not parallel to it.', 'The right angle is at the point of contact, not at the external point.'],
        [
          { prompt: 'The radius of a circle is 3 cm. What is the angle between the radius and the tangent at its end?', answer: '90', explanation: 'The tangent is perpendicular to the radius.' },
          { prompt: 'A point is 5 cm from the centre of a circle of radius 3 cm. Find the tangent length.', answer: '4', explanation: '√(25 − 9) = 4.' },
        ],
      ),
    },
  },
  {
    id: 't10_circle_secant',
    chapterId: 'ch10_circle',
    name: 'Tangents from an External Point',
    classLevel: 10,
    stage: 'current',
    summary: 'Two tangents from an external point are equal in length; secants cut the circle at two points.',
    position: 2,
    prerequisites: ['t10_circle_tangent'],
    lesson: {
      title: 'Two equal tangents, one right triangle each',
      minutes: 8,
      body: L(
        'From a point outside a circle exactly two tangents can be drawn, and they are equal in length.',
        'The two tangent lengths are equal because each forms a right triangle with the same hypotenuse and the same radius.',
        [
          ['Equal tangents', 'PA = PB when both are tangents from P.'],
          ['Find the length', 'PT = √(OT² − r²): for OT = 13 and r = 5, PT = 12.'],
          ['Secant versus tangent', 'A secant crosses the circle at two points; a tangent touches it at one.'],
        ],
        [
          {
            problem: 'The tangent from a point 13 cm from the centre of a circle of radius 5 cm has what length?',
            work: ['Right triangle with hypotenuse 13 and one leg 5', 'PT² = 169 − 25 = 144'],
            answer: '12 cm',
          },
        ],
        ['The external distance is the hypotenuse, so it is the largest side.', 'Two tangents from the same point are equal, not one double the other.'],
        [
          { prompt: 'From an external point, how many tangents can be drawn to a circle?', answer: '2', explanation: 'Exactly two.' },
          { prompt: 'PA and PB are tangents from P, and PA = 7 cm. Find PB.', answer: '7', explanation: 'Tangents from an external point are equal.' },
        ],
      ),
    },
  },

  // ------------------------------ 10. Mensuration ------------------------------
  {
    id: 't10_mens_sa',
    chapterId: 'ch10_mens',
    name: 'Surface Areas of Solids',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Curved and total surface areas of cylinders, cones and spheres, and the cube and cuboid as baselines.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Unroll the surface, then measure',
      minutes: 8,
      body: L(
        'Surface area is the area of the outside. Unrolling a cylinder gives a rectangle whose length is the circumference 2πr.',
        'Curved surface of a cylinder = 2πrh. Total = 2πr(r + h). Cone: πrl curved, πr(r + l) total, where l is the slant height.',
        [
          ['Curved area of a cylinder', 'r = 7, h = 10 with π = 22/7: 2 × 22/7 × 7 × 10 = 440 cm².'],
          ['Total area adds the circles', 'For a closed cylinder add 2πr² to the curved area.'],
          ['Cube', 'A cube of edge 5 has total surface area 6 × 5² = 150 cm².'],
        ],
        [
          {
            problem: 'Find the curved surface area of a cylinder with radius 7 cm and height 10 cm (π = 22/7).',
            work: ['CSA = 2πrh', '= 2 × 22/7 × 7 × 10'],
            answer: '440 cm²',
          },
        ],
        ['Curved surface area leaves out the two circular ends; total surface area includes them.', 'The slant height l is not the vertical height h.'],
        [
          { prompt: 'Find the total surface area of a cube of edge 5 cm.', answer: '150', explanation: '6 × 25 = 150.' },
          { prompt: 'Find the curved surface area of a cylinder with r = 7 and h = 5 (π = 22/7).', answer: '220', explanation: '2 × 22/7 × 7 × 5 = 220.' },
        ],
      ),
    },
  },
  {
    id: 't10_mens_vol',
    chapterId: 'ch10_mens',
    name: 'Volumes and the Frustum',
    classLevel: 10,
    stage: 'current',
    summary: 'Volumes of cylinders, cones and spheres, and the volume of a frustum of a cone.',
    position: 2,
    prerequisites: ['t10_mens_sa'],
    lesson: {
      title: 'Three factors for a cone, three for a cylinder',
      minutes: 9,
      body: L(
        'Volume counts how much space a solid fills. A cone is exactly one third of the cylinder with the same base and height.',
        'Cylinder V = πr²h. Cone V = ⅓πr²h. Sphere V = 4/3 πr³. Frustum V = ⅓πh(r₁² + r₁r₂ + r₂²).',
        [
          ['Cylinder', 'r = 7, h = 10 with π = 22/7: V = 22/7 × 49 × 10 = 1540 cm³.'],
          ['Cone', 'r = 3, h = 7: V = ⅓ × 22/7 × 9 × 7 = 66 cm³.'],
        ],
        [
          {
            problem: 'Find the volume of a cone with radius 3 cm and height 7 cm (π = 22/7).',
            work: ['V = ⅓πr²h', '= ⅓ × 22/7 × 9 × 7', '= 66'],
            answer: '66 cm³',
          },
        ],
        ['Forgetting the ⅓ gives the cylinder volume instead of the cone volume.', 'The frustum uses r₁² + r₁r₂ + r₂², not (r₁ − r₂)².'],
        [
          { prompt: 'Find the volume of a cylinder with r = 7 and h = 10 (π = 22/7).', answer: '1540', explanation: '22/7 × 49 × 10.' },
          { prompt: 'A cone and a cylinder have the same base and height. What fraction of the cylinder is the cone?', answer: '1/3', explanation: 'The cone is one third of the cylinder.' },
        ],
      ),
    },
  },

  // ------------------------------ 11. Trigonometry ------------------------------
  {
    id: 't10_trig_ratios',
    chapterId: 'ch10_trig',
    name: 'Trigonometric Ratios',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Defining sin, cos and tan as side ratios in a right triangle and using the standard-angle values.',
    position: 1,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'Sides get names, then ratios',
      minutes: 8,
      body: L(
        'In a right triangle the sides are named relative to the chosen angle: opposite, adjacent and hypotenuse.',
        'sin θ = opposite/hypotenuse, cos θ = adjacent/hypotenuse, tan θ = opposite/adjacent. The hypotenuse is always the longest side.',
        [
          ['Read the triangle', 'If tan A = 3/4, take opposite 3 and adjacent 4, so the hypotenuse is 5.'],
          ['Standard angles', 'sin 30° = 1/2, cos 60° = 1/2, tan 45° = 1.'],
        ],
        [
          {
            problem: 'If tan A = 3/4, find sin A.',
            work: ['opposite = 3, adjacent = 4', 'hypotenuse = √(9 + 16) = 5', 'sin A = 3/5'],
            answer: '3/5',
          },
        ],
        ['sin is opposite over hypotenuse, not adjacent over hypotenuse.', 'The ratios use the hypotenuse for sin and cos, never for tan.'],
        [
          { prompt: 'If tan A = 3/4 and the hypotenuse is 5, what is cos A?', answer: '4/5', explanation: 'adjacent/hypotenuse = 4/5.' },
          { prompt: 'What is tan 45°?', answer: '1', explanation: 'Opposite and adjacent sides are equal.' },
        ],
      ),
    },
  },
  {
    id: 't10_trig_ident',
    chapterId: 'ch10_trig',
    name: 'Identities and Complementary Angles',
    classLevel: 10,
    stage: 'current',
    summary: 'Using sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ, and sin(90° − θ) = cos θ.',
    position: 2,
    prerequisites: ['t10_trig_ratios'],
    lesson: {
      title: 'The three identities you reuse everywhere',
      minutes: 9,
      body: L(
        'Trigonometric identities are equations true for every angle. They come straight from Pythagoras in a right triangle.',
        'sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ, 1 + cot²θ = cosec²θ. Complementary angles swap the ratios: sin(90° − θ) = cos θ.',
        [
          ['Square notation', 'sin²θ means (sin θ)², not sin(θ²).'],
          ['Rearrange, do not invent', 'sec²θ − tan²θ = 1 is the second identity rearranged.'],
          ['Complementary pairs', 'sin 40° = cos 50° because 40° + 50° = 90°.'],
        ],
        [
          {
            problem: 'Evaluate sec²θ − tan²θ.',
            work: ['1 + tan²θ = sec²θ', 'Subtract tan²θ from both sides'],
            answer: '1',
          },
        ],
        ['sin²θ + cos²θ = 1, not sin θ + cos θ = 1.', 'sec is 1/cos, so sec²θ is never zero.'],
        [
          { prompt: 'What is sin²θ + cos²θ?', answer: '1', explanation: 'It is the Pythagorean identity.' },
          { prompt: 'If sin 40° = cos θ, what is θ in degrees?', answer: '50', explanation: 'The angles are complementary.' },
        ],
      ),
    },
  },

  // ---------------------- 12. Applications of Trigonometry ----------------------
  {
    id: 't10_trigapp_angles',
    chapterId: 'ch10_trigapp',
    name: 'Angles of Elevation and Depression',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Reading the angle of elevation upward from the horizontal and the angle of depression downward from the horizontal.',
    position: 1,
    prerequisites: ['t10_trig_ratios'],
    lesson: {
      title: 'Look up, look down, measure from the horizontal',
      minutes: 7,
      body: L(
        'Both angles are measured from the horizontal, never from the vertical object you are looking at.',
        'The angle of elevation is measured upward from the horizontal; the angle of depression is measured downward. They are equal when the two observers are at opposite ends of the same horizontal.',
        [
          ['Elevation', 'Standing on the ground looking at the top of a tower, the angle is between the line of sight and the ground.'],
          ['Depression', 'From the top of a cliff, the angle is between the line of sight and the horizontal line through your eye.'],
        ],
        [
          {
            problem: 'The angle of elevation of the top of a tower from a point on the ground is measured between which two lines?',
            work: ['The observer looks upward', 'The line of sight and the horizontal through the observer'],
            answer: 'The line of sight and the horizontal',
          },
        ],
        ['Measuring from the vertical tower instead of the horizontal gives 90° minus the correct angle.', 'The angle of depression is not measured from the ground at the top of the building.'],
        [
          { prompt: 'An observer looks down at a car from a building. Is the angle measured an angle of elevation or depression? Enter elevation or depression.', answer: 'depression', explanation: 'Looking down gives the angle of depression.' },
          { prompt: 'If the angle of depression from a window is 30°, what is the angle of elevation from the car to the window?', answer: '30', explanation: 'The two angles are equal.' },
        ],
      ),
    },
  },
  {
    id: 't10_trigapp_heights',
    chapterId: 'ch10_trigapp',
    name: 'Heights and Distances',
    classLevel: 10,
    stage: 'current',
    summary: 'Turning a heights-and-distances situation into a right triangle and solving it with the standard ratios.',
    position: 2,
    prerequisites: ['t10_trigapp_angles'],
    lesson: {
      title: 'Draw the triangle before you calculate',
      minutes: 9,
      body: L(
        'Every heights-and-distances problem becomes one right triangle: the vertical height, the horizontal distance, and the line of sight.',
        'Choose the ratio that uses the two sides you know: tan = opposite/adjacent, sin = opposite/hypotenuse, cos = adjacent/hypotenuse.',
        [
          ['45° is the easy case', 'tan 45° = 1, so the height equals the horizontal distance.'],
          ['30° and 60°', 'At 30°, height = distance/√3; at 60°, height = distance × √3.'],
          ['Ladder problems', 'The ladder is the hypotenuse, so use sin or cos, not tan.'],
        ],
        [
          {
            problem: 'From a point 30 m from the foot of a tower, the angle of elevation of the top is 45°. Find the height of the tower.',
            work: ['tan 45° = height / distance', '1 = h / 30'],
            answer: '30 m',
          },
        ],
        ['Multiplying by √3 when you should divide is the usual 30°/60° error.', 'The ladder is the hypotenuse: using tan there confuses the slant with the height.'],
        [
          { prompt: 'From 20 m away, the angle of elevation is 45°. Find the height.', answer: '20', explanation: 'tan 45° = 1.' },
          { prompt: 'A 10 m ladder makes 30° with the ground. How high up the wall does it reach?', answer: '5', explanation: 'height = 10 sin 30° = 5.' },
        ],
      ),
    },
  },

  // ------------------------------- 13. Probability -------------------------------
  {
    id: 't10_prob_basic',
    chapterId: 'ch10_prob',
    name: 'Theoretical and Experimental Probability',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Counting favourable and total outcomes, and telling theoretical probability from observed frequency.',
    position: 1,
    prerequisites: ['c_frac'],
    lesson: {
      title: 'Count outcomes, then divide',
      minutes: 7,
      body: L(
        'Theoretical probability is favourable outcomes divided by total equally likely outcomes. Experimental probability uses what actually happened.',
        'P(E) = favourable outcomes ÷ total outcomes, and it always lies between 0 and 1.',
        [
          ['A die', 'A fair die has 6 outcomes. Getting an even number has 3 favourable outcomes, so P = 3/6 = 1/2.'],
          ['Experimental differs', 'If 12 of 50 tossed coins showed heads, the experimental probability is 12/50 = 6/25, not exactly 1/2.'],
        ],
        [
          {
            problem: 'A die is thrown once. Find the probability of getting an even number.',
            work: ['Favourable outcomes: 2, 4, 6 → 3', 'Total outcomes: 6', 'P = 3/6'],
            answer: '1/2',
          },
        ],
        ['Probability is not a count: 3 favourable outcomes is not the answer, 3/6 is.', 'Experimental probability need not equal the theoretical value in a small number of trials.'],
        [
          { prompt: 'A die is thrown once. Find P(getting a 4).', answer: '1/6', explanation: 'One favourable outcome out of six.' },
          { prompt: 'A coin is tossed 20 times and shows heads 8 times. What is the experimental probability of heads?', answer: '2/5', explanation: '8/20 simplifies to 2/5.' },
        ],
      ),
    },
  },
  {
    id: 't10_prob_events',
    chapterId: 'ch10_prob',
    name: 'Events, Complements and Cards',
    classLevel: 10,
    stage: 'current',
    summary: 'Using P(not E) = 1 − P(E), and counting outcomes for cards, dice and bags of coloured balls.',
    position: 2,
    prerequisites: ['t10_prob_basic'],
    lesson: {
      title: 'The complement is the shortcut',
      minutes: 8,
      body: L(
        'The complement of an event is "everything else". Since the probabilities of all outcomes add to 1, the complement is 1 − P(E).',
        'P(not E) = 1 − P(E). A deck has 52 cards: 4 aces, 13 of each suit, 26 red and 26 black.',
        [
          ['Complement', 'P(not an ace) = 1 − 4/52 = 48/52 = 12/13.'],
          ['Bags', 'With 3 red and 2 blue balls, P(red) = 3/5 and P(blue) = 2/5.'],
          ['Impossible and certain', 'P = 0 for an impossible event and P = 1 for a certain one.'],
        ],
        [
          {
            problem: 'One card is drawn from a deck of 52. Find P(not an ace).',
            work: ['There are 4 aces, so P(ace) = 4/52', 'P(not ace) = 1 − 4/52', '= 48/52 = 12/13'],
            answer: '12/13',
          },
        ],
        ['Forgetting to simplify is a presentation error; forgetting to subtract from 1 is a real error.', 'A deck has 52 cards, not 54.'],
        [
          { prompt: 'A bag has 3 red and 2 blue balls. Find P(blue).', answer: '2/5', explanation: '2 favourable out of 5.' },
          { prompt: 'If P(E) = 0.35, find P(not E).', answer: '0.65', explanation: '1 − 0.35.' },
        ],
      ),
    },
  },

  // -------------------------------- 14. Statistics --------------------------------
  {
    id: 't10_stats_mean',
    chapterId: 'ch10_stats',
    name: 'Mean of Grouped Data',
    classLevel: 10,
    stage: 'bridge',
    summary: 'Finding the mean directly and from a frequency table, including the assumed-mean and step-deviation shortcuts.',
    position: 1,
    prerequisites: ['c_ops'],
    lesson: {
      title: 'Total divided by count',
      minutes: 8,
      body: L(
        'The mean balances the data: every value is shared equally. With frequencies, each value counts as many times as its frequency.',
        'Mean = sum of all values ÷ number of values. With frequencies, mean = Σfx ÷ Σf.',
        [
          ['Simple mean', '2, 4, 6, 8, 10 add to 30 and there are 5 values, so the mean is 6.'],
          ['Grouped data', 'Use class marks as x and multiply each by its frequency before dividing by the total frequency.'],
        ],
        [
          {
            problem: 'Find the mean of 2, 4, 6, 8, 10.',
            work: ['Sum = 2 + 4 + 6 + 8 + 10 = 30', 'Number of values = 5', 'Mean = 30 ÷ 5'],
            answer: '6',
          },
        ],
        ['Divide by the total frequency, not by the number of classes.', 'In step-deviation, multiply the mean deviation back by the class size h.'],
        [
          { prompt: 'Find the mean of 3, 6, 9, 12.', answer: '7.5', explanation: '30 ÷ 4 = 7.5.' },
          { prompt: 'The mean of 5 numbers is 8. Find their sum.', answer: '40', explanation: 'Sum = mean × count = 5 × 8.' },
        ],
      ),
    },
  },
  {
    id: 't10_stats_median',
    chapterId: 'ch10_stats',
    name: 'Median, Mode and Ogive',
    classLevel: 10,
    stage: 'current',
    summary: 'Finding the median and mode of grouped data, reading an ogive, and the empirical relation 3 median = mode + 2 mean.',
    position: 2,
    prerequisites: ['t10_stats_mean'],
    lesson: {
      title: 'The middle value and the most common one',
      minutes: 9,
      body: L(
        'The median is the middle value when the data is ordered; the mode is the value that occurs most often.',
        'For grouped data the median lies in the class where the cumulative frequency passes n/2. The empirical relation is 3 median = mode + 2 mean.',
        [
          ['Median of a list', 'For 3, 5, 7, 9, 11 the middle value is 7.'],
          ['Mode of a list', 'For 2, 3, 3, 4, 5, 3 the value 3 appears three times, so the mode is 3.'],
          ['Ogive', 'A cumulative frequency curve reads the median at the point where the cumulative frequency is n/2.'],
        ],
        [
          {
            problem: 'Find the median of 3, 5, 7, 9, 11.',
            work: ['Arrange in order: already ordered', 'There are 5 values, so the middle is the 3rd', 'Median = 7'],
            answer: '7',
          },
        ],
        ['The median needs the data in order — the middle of an unsorted list is meaningless.', 'For an even count the median is the mean of the two middle values.'],
        [
          { prompt: 'Find the median of 4, 8, 6, 2.', answer: '5', explanation: 'Ordered: 2, 4, 6, 8; average of 4 and 6.' },
          { prompt: 'Find the mode of 5, 7, 7, 9.', answer: '7', explanation: '7 occurs twice.' },
        ],
      ),
    },
  },
];
