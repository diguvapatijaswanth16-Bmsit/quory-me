// ---------------------------------------------------------------------------
// Deterministic maths solver used by the built-in tutor.
//
// The tutor must be able to answer a question correctly without an LLM key, so
// this module works out arithmetic and one-variable linear equations exactly
// (rational arithmetic, no floating point rounding) and returns language-neutral
// working. Step lines contain only mathematics, so they read the same in every
// interface language; the tutor adds localised labels around them.
// ---------------------------------------------------------------------------

type Rat = { n: number; d: number };

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function rat(n: number, d = 1): Rat {
  if (d === 0) throw new Error('zero denominator');
  if (!Number.isInteger(n) || !Number.isInteger(d)) {
    const scale = 1e6;
    n = Math.round(n * scale);
    d = Math.round(d * scale);
  }
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (sign * n) / g, d: Math.abs(d) / g };
}

const ZERO: Rat = { n: 0, d: 1 };
const ONE: Rat = { n: 1, d: 1 };

const add = (a: Rat, b: Rat): Rat => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Rat, b: Rat): Rat => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Rat, b: Rat): Rat => rat(a.n * b.n, a.d * b.d);
const div = (a: Rat, b: Rat): Rat | null => (b.n === 0 ? null : rat(a.n * b.d, a.d * b.n));
const neg = (a: Rat): Rat => ({ n: -a.n, d: a.d });
const isZero = (a: Rat): boolean => a.n === 0;
const isInt = (a: Rat): boolean => a.d === 1;

function fmtRat(a: Rat): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

function fmtDecimal(a: Rat): string | null {
  if (a.d === 1) return null;
  let d = a.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  if (d !== 1 || a.d > 10000) return null;
  const value = a.n / a.d;
  return String(Number(value.toFixed(6)));
}

// ------------------------------- tokenizer ----------------------------------

type Token =
  | { t: 'num'; v: Rat }
  | { t: 'var'; name: string }
  | { t: 'op'; v: string }
  | { t: 'lp' }
  | { t: 'rp' };

function normalizeMath(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙✕]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[²]/g, '^2')
    .replace(/[³]/g, '^3')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(src: string, allowVars: boolean): Token[] | null {
  const s = src.replace(/\s+/g, '');
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const raw = s.slice(i, j);
      if ((raw.match(/\./g) ?? []).length > 1 || !/\d/.test(raw)) return null;
      const decimals = (raw.split('.')[1] ?? '').length;
      const scale = 10 ** decimals;
      out.push({ t: 'num', v: rat(Math.round(Number(raw) * scale), scale) });
      i = j;
      continue;
    }
    if (/[a-z]/i.test(ch)) {
      if (!allowVars) return null;
      out.push({ t: 'var', name: ch.toLowerCase() });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      out.push({ t: 'op', v: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      out.push({ t: 'lp' });
      i++;
      continue;
    }
    if (ch === ')') {
      out.push({ t: 'rp' });
      i++;
      continue;
    }
    return null;
  }
  return out;
}

// --------------------------- linear expression parser -----------------------

interface Poly {
  a: Rat; // coefficient of the variable
  b: Rat; // constant
}

const polyVar = (): Poly => ({ a: ONE, b: ZERO });
const polyConst = (v: Rat): Poly => ({ a: ZERO, b: v });

function polyMul(x: Poly, y: Poly): Poly | null {
  if (!isZero(x.a) && !isZero(y.a)) return null; // x * x is not linear
  return { a: add(mul(x.a, y.b), mul(y.a, x.b)), b: mul(x.b, y.b) };
}

class PolyParser {
  private i = 0;
  private vars = new Set<string>();
  private tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  get variable(): string | null {
    return this.vars.size === 1 ? [...this.vars][0] : null;
  }

  parse(): Poly | null {
    const node = this.expr();
    if (!node || this.i !== this.tokens.length) return null;
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.i];
  }

  private expr(): Poly | null {
    let left = this.term();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        this.i++;
        const right = this.term();
        if (!right) return null;
        left = { a: t.v === '+' ? add(left.a, right.a) : sub(left.a, right.a), b: t.v === '+' ? add(left.b, right.b) : sub(left.b, right.b) };
      } else break;
    }
    return left;
  }

  private startsPrimary(t: Token | undefined): boolean {
    return !!t && (t.t === 'num' || t.t === 'var' || t.t === 'lp');
  }

  private term(): Poly | null {
    let left = this.power();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        this.i++;
        const right = this.power();
        if (!right) return null;
        if (t.v === '*') {
          const product = polyMul(left, right);
          if (!product) return null;
          left = product;
        } else {
          if (!isZero(right.a) || isZero(right.b)) return null;
          const a = div(left.a, right.b);
          const b = div(left.b, right.b);
          if (!a || !b) return null;
          left = { a, b };
        }
      } else if (this.startsPrimary(t)) {
        const right = this.power();
        if (!right) return null;
        const product = polyMul(left, right);
        if (!product) return null;
        left = product;
      } else break;
    }
    return left;
  }

  private power(): Poly | null {
    const base = this.unary();
    if (!base) return null;
    const t = this.peek();
    if (t && t.t === 'op' && t.v === '^') {
      this.i++;
      const exponent = this.power();
      if (!exponent || !isZero(exponent.a) || !isInt(exponent.b)) return null;
      const e = exponent.b.n;
      if (e === 0) return isZero(base.a) ? polyConst(ONE) : null;
      if (e === 1) return base;
      if (e < 0 || e > 3 || !isZero(base.a)) return null;
      return polyConst(rat(base.b.n ** e, base.b.d ** e));
    }
    return base;
  }

  private unary(): Poly | null {
    const t = this.peek();
    if (t && t.t === 'op' && (t.v === '-' || t.v === '+')) {
      this.i++;
      const inner = this.unary();
      if (!inner) return null;
      return t.v === '-' ? { a: neg(inner.a), b: neg(inner.b) } : inner;
    }
    return this.primary();
  }

  private primary(): Poly | null {
    const t = this.peek();
    if (!t) return null;
    if (t.t === 'num') {
      this.i++;
      return polyConst(t.v);
    }
    if (t.t === 'var') {
      this.i++;
      this.vars.add(t.name);
      if (this.vars.size > 1) return null;
      return polyVar();
    }
    if (t.t === 'lp') {
      this.i++;
      const node = this.expr();
      const close = this.peek();
      if (!node || !close || close.t !== 'rp') return null;
      this.i++;
      return node;
    }
    return null;
  }
}

function fmtPoly(p: Poly, variable: string): string {
  const { a, b } = p;
  let head = '';
  if (!isZero(a)) {
    if (isInt(a)) {
      if (a.n === 1) head = variable;
      else if (a.n === -1) head = `-${variable}`;
      else head = `${a.n}${variable}`;
    } else if (Math.abs(a.n) === 1) {
      head = `${a.n === 1 ? '' : '-'}${variable}/${a.d}`;
    } else {
      head = `${a.n}${variable}/${a.d}`;
    }
  }
  if (isZero(a)) return fmtRat(b);
  if (isZero(b)) return head;
  return `${head}${b.n < 0 ? ' - ' : ' + '}${fmtRat({ n: Math.abs(b.n), d: b.d })}`;
}

/** Rewrite mixed numbers such as "2 3/4" as (2+3/4) before parsing. */
function expandMixedNumbers(src: string): string {
  return src.replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, '($1+$2/$3)');
}

/** Replace the variable with its value, keeping brackets where they are needed. */
function substituteVariable(expr: string, variable: string, value: string): string {
  let out = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch !== variable) {
      out += ch;
      continue;
    }
    const previous = out[out.length - 1] ?? '';
    const next = expr[i + 1] ?? '';
    const needsBrackets = (previous !== '' && /[0-9a-z)]/i.test(previous)) || /[0-9a-z(]/i.test(next);
    out += needsBrackets ? `(${value})` : value;
  }
  return out;
}

function echoLine(src: string): string {
  return normalizeMath(src)
    .replace(/\s*\*\s*/g, ' × ')
    .replace(/\s*=\s*/g, ' = ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SolvedProblem {
  input: string;
  kind: 'equation' | 'arithmetic';
  answer: string;
  steps: string[];
  check: string | null;
  conceptId: string | null;
  value: number | null;
}

// ------------------------------ equation solver -----------------------------

function solveEquation(src: string): SolvedProblem | null {
  const cleaned = normalizeMath(src);
  const parts = cleaned.split('=');
  if (parts.length !== 2) return null;
  const [lhsRaw, rhsRaw] = parts;
  if (!/[a-z]/i.test(cleaned) || !/\d/.test(cleaned)) return null;

  const lhsTokens = tokenize(lhsRaw, true);
  const rhsTokens = tokenize(rhsRaw, true);
  if (!lhsTokens || !rhsTokens || !lhsTokens.length || !rhsTokens.length) return null;

  const lhsParser = new PolyParser(lhsTokens);
  const rhsParser = new PolyParser(rhsTokens);
  const left = lhsParser.parse();
  const right = rhsParser.parse();
  if (!left || !right) return null;

  const variable = lhsParser.variable ?? rhsParser.variable;
  if (!variable) return null;
  if (lhsParser.variable && rhsParser.variable && lhsParser.variable !== rhsParser.variable) return null;

  const a = sub(left.a, right.a);
  const b = sub(right.b, left.b);
  // "x = 3" is already a statement of the answer, not a problem to solve.
  if (isInt(a) && a.n === 1 && isZero(left.b) && isZero(right.a)) return null;
  const steps: string[] = [echoLine(src)];
  const simplified = `${fmtPoly(left, variable)} = ${fmtPoly(right, variable)}`;
  if (simplified !== steps[0]) steps.push(simplified);

  if (isZero(a)) {
    if (isZero(b)) {
      steps.push(`${variable}: every value works`);
      return {
        input: cleaned,
        kind: 'equation',
        answer: `every value of ${variable}`,
        steps,
        check: null,
        conceptId: 'c_lin',
        value: null,
      };
    }
    steps.push(`${fmtRat(b)} = 0`);
    return {
      input: cleaned,
      kind: 'equation',
      answer: 'no solution',
      steps,
      check: null,
      conceptId: 'c_lin',
      value: null,
    };
  }

  const x = div(b, a);
  if (!x) return null;

  const term = fmtPoly({ a, b: ZERO }, variable);
  if (isZero(right.a) && !isZero(left.b)) {
    const sign = left.b.n < 0 ? '+' : '-';
    const magnitude = fmtRat({ n: Math.abs(left.b.n), d: left.b.d });
    steps.push(`${term} = ${fmtRat(right.b)} ${sign} ${magnitude}`);
  }
  const equationForm = `${term} = ${fmtRat(b)}`;
  if (steps[steps.length - 1] !== equationForm) steps.push(equationForm);
  if (!(isInt(a) && a.n === 1)) {
    const divisionLine = `${variable} = ${fmtRat(b)} ÷ ${fmtRat(a)}`;
    if (!steps.includes(divisionLine)) steps.push(divisionLine);
  }
  const answerLine = `${variable} = ${fmtRat(x)}`;
  if (steps[steps.length - 1] !== answerLine) steps.push(answerLine);

  const leftValue = add(mul(left.a, x), left.b);
  const check = `${substituteVariable(lhsRaw.trim(), variable, fmtRat(x))} = ${fmtRat(leftValue)} ✓`;

  const hasBrackets = /[a-z)]\s*\(/i.test(cleaned) || /\(/.test(cleaned);
  const conceptId = hasBrackets ? 'se_brackets' : !isZero(right.a) ? 'c_multistep' : 'c_lin';

  return {
    input: cleaned,
    kind: 'equation',
    answer: answerLine,
    steps,
    check,
    conceptId,
    value: x.n / x.d,
  };
}

// ----------------------------- arithmetic solver ----------------------------

type ANode =
  | { k: 'num'; v: Rat }
  | { k: 'op'; o: string; a: ANode; b: ANode };

class ArithParser {
  private i = 0;
  private tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): ANode | null {
    const node = this.expr();
    if (!node || this.i !== this.tokens.length) return null;
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.i];
  }

  private expr(): ANode | null {
    let left = this.term();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        this.i++;
        const right = this.term();
        if (!right) return null;
        left = { k: 'op', o: t.v, a: left, b: right };
      } else break;
    }
    return left;
  }

  private startsPrimary(t: Token | undefined): boolean {
    return !!t && (t.t === 'num' || t.t === 'lp');
  }

  private term(): ANode | null {
    let left = this.power();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        this.i++;
        const right = this.power();
        if (!right) return null;
        left = { k: 'op', o: t.v, a: left, b: right };
      } else if (this.startsPrimary(t)) {
        const right = this.power();
        if (!right) return null;
        left = { k: 'op', o: '*', a: left, b: right };
      } else break;
    }
    return left;
  }

  private power(): ANode | null {
    const base = this.unary();
    if (!base) return null;
    const t = this.peek();
    if (t && t.t === 'op' && t.v === '^') {
      this.i++;
      const exponent = this.power();
      if (!exponent) return null;
      return { k: 'op', o: '^', a: base, b: exponent };
    }
    return base;
  }

  private unary(): ANode | null {
    const t = this.peek();
    if (t && t.t === 'op' && (t.v === '-' || t.v === '+')) {
      this.i++;
      const inner = this.unary();
      if (!inner) return null;
      return t.v === '-' ? { k: 'op', o: 'neg', a: inner, b: { k: 'num', v: ZERO } } : inner;
    }
    return this.primary();
  }

  private primary(): ANode | null {
    const t = this.peek();
    if (!t) return null;
    if (t.t === 'num') {
      this.i++;
      return { k: 'num', v: t.v };
    }
    if (t.t === 'lp') {
      this.i++;
      const node = this.expr();
      const close = this.peek();
      if (!node || !close || close.t !== 'rp') return null;
      this.i++;
      return node;
    }
    return null;
  }
}

const OP_SYMBOL: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };

function stepLines(o: string, a: Rat, b: Rat, result: Rat): string[] {
  const symbol = OP_SYMBOL[o] ?? o;
  const left = a.n < 0 && (o === '*' || o === '/') ? `(${fmtRat(a)})` : fmtRat(a);
  const right = b.n < 0 ? `(${fmtRat(b)})` : fmtRat(b);
  if ((o === '+' || o === '-') && a.d !== b.d) {
    const L = lcm(a.d, b.d);
    if (L <= 2000) {
      const na = Math.round(a.n * (L / a.d));
      const nb = Math.round(b.n * (L / b.d));
      return [`${left} ${symbol} ${right} = ${na}/${L} ${symbol} ${nb}/${L} = ${fmtRat(result)}`];
    }
  }
  return [`${left} ${symbol} ${right} = ${fmtRat(result)}`];
}

function reduceArith(node: ANode, lines: string[]): Rat | null {
  if (node.k === 'num') return node.v;
  if (node.o === 'neg') {
    const inner = reduceArith(node.a, lines);
    return inner ? neg(inner) : null;
  }
  const a = reduceArith(node.a, lines);
  const b = reduceArith(node.b, lines);
  if (!a || !b) return null;
  let result: Rat | null;
  switch (node.o) {
    case '+':
      result = add(a, b);
      break;
    case '-':
      result = sub(a, b);
      break;
    case '*':
      result = mul(a, b);
      break;
    case '/':
      result = div(a, b);
      break;
    case '^':
      if (!isInt(b) || b.n < 0 || b.n > 6) return null;
      result = rat(a.n ** b.n, a.d ** b.n);
      break;
    default:
      return null;
  }
  if (!result) return null;
  // A literal fraction such as 3/4 is already in lowest terms, so skip the
  // noisy "3 ÷ 4 = 3/4" line; a simplification like 18/24 → 3/4 is kept.
  const redundantLiteral =
    node.o === '/' && a.d === 1 && b.d === 1 && result.d === b.n && Math.abs(result.n) === Math.abs(a.n);
  if (!redundantLiteral) lines.push(...stepLines(node.o, a, b, result));
  return result;
}

function countOps(node: ANode, counts: { plus: number; times: number; divide: number }): void {
  if (node.k === 'num') return;
  if (node.o === '+' || node.o === '-') counts.plus++;
  if (node.o === '*') counts.times++;
  if (node.o === '/') counts.divide++;
  countOps(node.a, counts);
  countOps(node.b, counts);
}

function solveArithmetic(src: string): SolvedProblem | null {
  const cleaned = normalizeMath(src);
  if (!/\d/.test(cleaned)) return null;
  if (!/[+\-*/^]/.test(cleaned)) return null;
  if (/^[-+]?\d+(\.\d+)?$/.test(cleaned)) return null;

  const expanded = expandMixedNumbers(cleaned);
  const tokens = tokenize(expanded, false);
  if (!tokens || !tokens.length) return null;
  const node = new ArithParser(tokens).parse();
  if (!node) return null;

  const lines: string[] = [];
  const value = reduceArith(node, lines);
  if (!value) return null;
  if (!lines.length) return null;

  const counts = { plus: 0, times: 0, divide: 0 };
  countOps(node, counts);
  const hasFraction = /[./]/.test(cleaned);
  const hasNegative = /(^|[(+*/^-])-/.test(cleaned);
  const conceptId = hasFraction ? (counts.plus ? 'r_addsub' : 'r_muldiv') : hasNegative ? 'c_neg' : 'c_ops';

  const answer = fmtRat(value);
  const decimal = fmtDecimal(value);
  const steps = lines.length > 8 ? [...lines.slice(0, 3), '…', ...lines.slice(-3)] : lines;
  if (decimal && decimal !== answer) steps.push(`${answer} = ${decimal}`);

  return {
    input: cleaned,
    kind: 'arithmetic',
    answer,
    steps,
    check: null,
    conceptId,
    value: value.n / value.d,
  };
}

// --------------------------- percentages ------------------------------------

function solvePercent(src: string): SolvedProblem | null {
  const text = normalizeMath(src);
  const match = text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of|on)?\s*(\d+(?:\.\d+)?)/i);
  if (!match) return null;
  const percent = Number(match[1]);
  const base = Number(match[2]);
  if (!Number.isFinite(percent) || !Number.isFinite(base)) return null;
  const rate = rat(Math.round(percent * 1000), 100000);
  const amount = rat(Math.round(base * 1000), 1000);
  const result = mul(rate, amount);
  const answer = fmtRat(result);
  const decimal = fmtDecimal(result);
  const steps = [`${percent}% = ${fmtRat(rate)}`, `${fmtRat(rate)} × ${fmtRat(amount)} = ${answer}`];
  if (decimal && decimal !== answer) steps.push(`${answer} = ${decimal}`);
  return {
    input: `${percent}% of ${base}`,
    kind: 'arithmetic',
    answer,
    steps,
    check: null,
    conceptId: 'fd_fracqty',
    value: result.n / result.d,
  };
}

// ------------------------------- extraction ---------------------------------

const FILLER_WORDS = new RegExp(
  '\\b(?:' +
    [
      'please', 'pls', 'can', 'could', 'would', 'you', 'your', 'help', 'me', 'my', 'mine',
      'tell', 'show', 'explain', 'teach', 'how', 'to', 'do', 'does', 'did', 'i', 'we',
      'what', 'whats', 'is', 'are', 'am', 'was', 'were', 'the', 'value', 'values',
      'answer', 'answers', 'solve', 'solving', 'simplify', 'simplifying', 'calculate',
      'calculating', 'evaluate', 'compute', 'work', 'out', 'find', 'and', 'with',
      'steps', 'step', 'by', 'for', 'now', 'sir', 'maam', 'this', 'that', 'it', 'its',
      'check', 'verify', 'got', 'think', 'why', 'give', 'more', 'another', 'example',
      'some', 'few', 'practice', 'question', 'questions', 'then', 'so', 'ok', 'okay',
      'hey', 'hi', 'hello', 'thanks', 'thank', 'good', 'nice', 'great', 'cool', 'of',
      'in', 'on', 'at', 'from', 'very', 'much', 'many', 'class', 'chapter', 'lesson',
      'concept', 'topic', 'question', 'sum', 'problem', 'correct', 'right', 'wrong',
      'if', 'but', 'not', 'no', 'yes', 'here', 'there', 'when', 'which', 'where',
    ].join('|') +
    ')\\b',
  'g',
);

function stripFiller(message: string): string {
  return normalizeMath(message)
    .toLowerCase()
    .replace(FILLER_WORDS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mathRuns(text: string): string[] {
  const runs: string[] = [];
  let current = '';
  const flush = () => {
    const trimmed = current.replace(/\s+/g, ' ').trim();
    if (trimmed) runs.push(trimmed);
    current = '';
  };
  for (const ch of text) {
    if (/[0-9a-z()+\-*/^.\s=]/.test(ch)) {
      current += ch;
    } else {
      flush();
    }
  }
  flush();
  return runs;
}

function trimRun(run: string): string {
  return run
    .replace(/^[\s=+\-*/^]+/, (match) => (/^[-+]/.test(match) ? match.slice(-1) : ''))
    .replace(/[\s=+\-*/^.]+$/, '')
    .trim();
}

const QUESTION_WORDS = /\b(?:solve|simplify|calculate|evaluate|compute|explain|why|how|what|find)\b|\?/i;
const CHECK_WORDS = /^(?:is|are|check|verify|am i|did i)\b/i;

/** True when the message asks for a new question rather than answering one. */
export function isNewQuestionRequest(message: string): boolean {
  const text = message.trim();
  if (CHECK_WORDS.test(text)) return false;
  return QUESTION_WORDS.test(text);
}

/** True when the message looks like a short answer a student typed. */
export function looksLikeStudentAnswer(message: string): boolean {
  const text = normalizeMath(message)
    .toLowerCase()
    .replace(/^(?:it'?s|its|the answer is|answer is|my answer is|i think|i got|is it|is|it is)\s+/, '')
    .replace(/[?!.]+$/, '')
    .trim();
  if (!text || text.length > 40) return false;
  if (/^[a-d]$/.test(text)) return true;
  if (/^[a-z]\s*=-?\d+(?:\.\d+)?$/.test(text.replace(/\s+/g, ''))) return true;
  if (/^[a-z]\s*=\s*[-+]?\d+\s*\/\s*\d+$/.test(text)) return true;
  if (/^[-+]?\d+(?:\.\d+)?\s*\/\s*\d+$/.test(text)) return true;
  if (/^[-+]?\d+(?:\.\d+)?$/.test(text)) return true;
  if (/^[-+]?\d*\s*[a-z]?\s*[+\-*/^]\s*[-+]?\d/.test(text)) return true;
  return false;
}

/**
 * Find and solve a maths problem inside a natural-language message. Returns null
 * when the message is not a solvable arithmetic or linear-equation question.
 */
export function solveMathProblem(message: string): SolvedProblem | null {
  const stripped = stripFiller(message);
  if (!/\d/.test(stripped)) return null;

  const percent = solvePercent(stripped);
  if (percent) return percent;

  const runs = mathRuns(stripped)
    .map(trimRun)
    .filter((run) => run.length >= 3 && /\d/.test(run));

  const candidates = [...runs];
  const whole = trimRun(stripped);
  if (whole && !candidates.includes(whole)) candidates.push(whole);

  // Equations first: they are the most specific and least ambiguous.
  for (const candidate of candidates) {
    if (!candidate.includes('=')) continue;
    if ((candidate.match(/=/g) ?? []).length !== 1) continue;
    const solved = solveEquation(candidate);
    if (solved) return solved;
  }
  for (const candidate of candidates) {
    if (candidate.includes('=')) continue;
    const solved = solveArithmetic(candidate);
    if (solved) return solved;
  }
  return null;
}
