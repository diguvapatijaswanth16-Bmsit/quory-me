import type { AnswerSpec } from '../shared/types.ts';

// ---------------------------------------------------------------------------
// Deterministic mathematical answer validation.
// Fractions/decimals are compared as exact rationals; algebraic answers are
// compared by evaluating both expressions at several sample points, so
// "12 + 3x" and "3x + 12" are recognised as the same answer.
// ---------------------------------------------------------------------------

export interface Rational {
  num: number;
  den: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function rational(num: number, den: number): Rational {
  if (den === 0) throw new Error('zero denominator');
  const sign = den < 0 ? -1 : 1;
  const g = gcd(num, den);
  return { num: (sign * num) / g, den: (sign * den) / g };
}

export function clean(raw: string): string {
  return raw
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[²]/g, '^2')
    .replace(/[³]/g, '^3')
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Parse "3/4", "-3/4", "0.75", "x = 5", "x=5", "5" into an exact rational. */
export function parseNumericInput(raw: string): Rational | null {
  let s = clean(raw);
  if (!s) return null;
  s = s.replace(/^[a-z]\s*=\s*/, '').replace(/^=\s*/, '');
  s = s.replace(/[(),]/g, '').replace(/\s/g, '');
  const frac = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    if (Number.isInteger(num) && Number.isInteger(den)) return rational(num, den);
    return rational(Math.round(num * 1e6), Math.round(den * 1e6));
  }
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    const value = Number(s);
    if (!Number.isFinite(value)) return null;
    const decimals = (s.split('.')[1] ?? '').length;
    const scale = 10 ** decimals;
    return rational(Math.round(value * scale), scale);
  }
  return null;
}

// ------------------------------ algebraic parser ------------------------------

type Token = { t: 'num'; v: number } | { t: 'var' } | { t: 'op'; v: string } | { t: 'paren'; v: '(' | ')' };

function tokenize(src: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  const s = src.replace(/\s+/g, '');
  while (i < s.length) {
    const ch = s[i];
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] ?? ''))) {
      let j = i;
      while (j < s.length && /[\d.]/.test(s[j])) j++;
      const v = Number(s.slice(i, j));
      if (!Number.isFinite(v)) return null;
      tokens.push({ t: 'num', v });
      i = j;
      continue;
    }
    if (/[a-z]/.test(ch)) {
      tokens.push({ t: 'var' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ t: 'op', v: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ t: 'paren', v: ch });
      i++;
      continue;
    }
    if (ch === '=') return null;
    return null;
  }
  return tokens;
}

type Node = { k: 'num'; v: number } | { k: 'var' } | { k: 'bin'; o: string; a: Node; b: Node } | { k: 'neg'; a: Node };

class Parser {
  private i = 0;
  private tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): Node | null {
    const node = this.expr();
    if (!node || this.i !== this.tokens.length) return null;
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.i];
  }

  private expr(): Node | null {
    let left = this.term();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) {
        this.i++;
        const right = this.term();
        if (!right) return null;
        left = { k: 'bin', o: t.v, a: left, b: right };
      } else break;
    }
    return left;
  }

  private startsPrimary(t: Token | undefined): boolean {
    return !!t && (t.t === 'num' || t.t === 'var' || (t.t === 'paren' && t.v === '('));
  }

  private term(): Node | null {
    let left = this.power();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) {
        this.i++;
        const right = this.power();
        if (!right) return null;
        left = { k: 'bin', o: t.v, a: left, b: right };
      } else if (this.startsPrimary(t)) {
        // implicit multiplication: 2x, 3(x+1), x(x+1)
        const right = this.power();
        if (!right) return null;
        left = { k: 'bin', o: '*', a: left, b: right };
      } else break;
    }
    return left;
  }

  private power(): Node | null {
    const base = this.unary();
    if (!base) return null;
    const t = this.peek();
    if (t && t.t === 'op' && t.v === '^') {
      this.i++;
      const exp = this.power();
      if (!exp) return null;
      return { k: 'bin', o: '^', a: base, b: exp };
    }
    return base;
  }

  private unary(): Node | null {
    const t = this.peek();
    if (t && t.t === 'op' && (t.v === '-' || t.v === '+')) {
      this.i++;
      const inner = this.unary();
      if (!inner) return null;
      return t.v === '-' ? { k: 'neg', a: inner } : inner;
    }
    return this.primary();
  }

  private primary(): Node | null {
    const t = this.peek();
    if (!t) return null;
    if (t.t === 'num') {
      this.i++;
      return { k: 'num', v: t.v };
    }
    if (t.t === 'var') {
      this.i++;
      return { k: 'var' };
    }
    if (t.t === 'paren' && t.v === '(') {
      this.i++;
      const node = this.expr();
      const close = this.peek();
      if (!node || !close || close.t !== 'paren' || close.v !== ')') return null;
      this.i++;
      return node;
    }
    return null;
  }
}

function evaluate(node: Node, x: number): number {
  switch (node.k) {
    case 'num':
      return node.v;
    case 'var':
      return x;
    case 'neg':
      return -evaluate(node.a, x);
    case 'bin': {
      const a = evaluate(node.a, x);
      const b = evaluate(node.b, x);
      switch (node.o) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return b === 0 ? NaN : a / b;
        case '^':
          return a ** b;
        default:
          return NaN;
      }
    }
  }
}

const SAMPLES = [0.5, 1, 2, -1, -2.25, 0.375, 3.5];

export function expressionsEquivalent(a: string, b: string): boolean {
  const ta = tokenize(clean(a));
  const tb = tokenize(clean(b));
  if (!ta || !tb || ta.length === 0 || tb.length === 0) return false;
  const na = new Parser(ta).parse();
  const nb = new Parser(tb).parse();
  if (!na || !nb) return false;
  let compared = 0;
  for (const s of SAMPLES) {
    const va = evaluate(na, s);
    const vb = evaluate(nb, s);
    if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
    const scale = Math.max(1, Math.abs(va), Math.abs(vb));
    if (Math.abs(va - vb) > 1e-6 * scale) return false;
    compared++;
  }
  return compared >= 3;
}

// ------------------------------ answer checking ------------------------------

export interface CheckOutcome {
  correct: boolean;
  canonical: string;
}

export function canonicalAnswer(spec: AnswerSpec, options?: { id: string; label: string }[]): string {
  switch (spec.type) {
    case 'numeric':
      return String(spec.value);
    case 'fraction':
      return `${spec.num}/${spec.den}`;
    case 'expression':
      return spec.value.replace(/\s+/g, ' ').trim();
    case 'choice':
      return options?.find((o) => o.id === spec.correctId)?.label ?? spec.correctId;
  }
}

/**
 * The value the client submits for a fully correct answer. Choice questions are
 * answered by option id, not by the display label, so use this (not
 * canonicalAnswer) whenever generating an answer programmatically.
 */
export function correctAnswerInput(spec: AnswerSpec): string {
  return spec.type === 'choice' ? spec.correctId : canonicalAnswer(spec);
}

export function checkAnswer(spec: AnswerSpec, raw: string): CheckOutcome {
  const canonical = canonicalAnswer(spec);
  const answer = clean(raw);
  if (!answer) return { correct: false, canonical };

  switch (spec.type) {
    case 'numeric':
    case 'fraction': {
      const parsed = parseNumericInput(answer);
      if (!parsed) return { correct: false, canonical };
      if (spec.type === 'fraction') {
        const target = rational(spec.num, spec.den);
        return { correct: parsed.num === target.num && parsed.den === target.den, canonical };
      }
      const tolerance = spec.tolerance ?? 1e-6;
      const value = parsed.num / parsed.den;
      return { correct: Math.abs(value - spec.value) <= Math.max(tolerance, 1e-9), canonical };
    }
    case 'expression':
      return { correct: expressionsEquivalent(answer, spec.value), canonical };
    case 'choice':
      return { correct: answer === spec.correctId.toLowerCase() || answer === canonical.toLowerCase(), canonical };
  }
}

/** Compare a submitted answer to a misconception rule's expected wrong answer. */
export function sameWrongAnswer(userAnswer: string, ruleAnswer: string): boolean {
  const a = clean(userAnswer);
  const b = clean(ruleAnswer);
  if (!a || !b) return false;
  if (a === b) return true;
  const pa = parseNumericInput(a);
  const pb = parseNumericInput(b);
  if (pa && pb) {
    const va = pa.num / pa.den;
    const vb = pb.num / pb.den;
    // Students often type a rounded decimal, so allow a small writer tolerance here.
    return Math.abs(va - vb) <= 0.01;
  }
  const strip = (s: string) => s.replace(/\s/g, '').replace(/\*/g, '');
  if (strip(a) === strip(b)) return true;
  const seemExpression = /[x]/.test(a) || /[x]/.test(b);
  if (seemExpression) return expressionsEquivalent(a, b);
  return false;
}
