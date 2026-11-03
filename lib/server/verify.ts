// Lightweight answer verifier. No Python, no network, no dependencies.
//
//  1. extractAnswer(): pull the final option letters or final number out of a model's worked solution.
//  2. verify(): compare the answers of several samples (self-consistency) and return
//     { answer, agreed, confidence }.
//  3. safeEval(): a hand-written recursive-descent evaluator for simple closed-form arithmetic
//     (+ - * / ^, parentheses, sqrt, ln, trig, pi, e, scientific notation). It never calls eval or
//     Function. checkArithmetic() uses it to re-compute chains such as "3 \times 10^8 / 2 = 1.5 \times 10^8"
//     inside a solution and counts the ones that do not hold.
//
// This file is also imported by scripts/eval/run.mjs (Node type stripping), so it must stay
// self-contained and use only erasable TypeScript syntax (no enums, no parameter properties,
// no imports from other project files).
//
// LATER STEP (not built): a SymPy sandbox (a Vercel Python function) could solve or check
// symbolic and multi-step problems that these string checks cannot (integrals, limits, equation
// systems, stoichiometry). It would plug in after verify(): same { answer, agreed, confidence }
// contract, with `agreed` meaning "SymPy reproduced the model's answer".

export type AnswerKind = "option" | "numeric";

export interface ParsedAnswer {
  kind: AnswerKind;
  /** Option letters sorted and joined ("ACD"), or the number as text. */
  value: string;
  number?: number;
}

export interface VerifyResult {
  /** Winning answer text ("B", "ACD", "4.47") or null if no sample had a parsable answer. */
  answer: string | null;
  /** The winning answer in parsed form (for answersMatch against another parse). */
  winner: ParsedAnswer | null;
  kind: AnswerKind;
  /** True when at least two samples gave an answer and all parsable answers match. */
  agreed: boolean;
  /** 0..1. Meant to be compared with a threshold; see CONFIDENCE_* below. */
  confidence: number;
  /** Samples that gave the winning answer / samples with any answer / samples given. */
  support: number;
  parsed: number;
  samples: number;
  /** Equality chains found in the winning sample that are arithmetically wrong. */
  arithmeticErrors: number;
  arithmeticChecked: number;
}

/* ----------------------------------------------------------------------------------------- *
 * Safe expression evaluator
 * ----------------------------------------------------------------------------------------- */

const MAX_EXPR_LEN = 300;
const MAX_DEPTH = 40;

const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  log: Math.log10, // in school maths and chemistry "log" is base 10
  log10: Math.log10,
  exp: Math.exp,
  abs: Math.abs,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

type Tok = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string };

function tokenize(src: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (c === " " || c === "\t") {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
      if (!m) return null;
      // "2e" followed by a letter is 2 * e, not an exponent: the regex above only takes e<digits>.
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-z]/i.test(c)) {
      const m = /^[a-z][a-z0-9]*/i.exec(src.slice(i))!;
      out.push({ t: "id", v: m[0].toLowerCase() });
      i += m[0].length;
    } else if (c === "*" && src[i + 1] === "*") {
      out.push({ t: "op", v: "^" });
      i += 2;
    } else if ("+-*/^()".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
    } else {
      return null;
    }
  }
  return out;
}

/**
 * Evaluate a plain-text arithmetic expression. Returns null for anything that is not a closed
 * numeric expression (unknown names, bad syntax, too long, too deep, non-finite result).
 */
export function safeEval(src: string): number | null {
  if (!src || src.length > MAX_EXPR_LEN) return null;
  const toks = tokenize(src);
  if (!toks || !toks.length) return null;
  let pos = 0;
  let depth = 0;
  const peek = () => toks[pos];
  const isOp = (v: string) => {
    const t = peek();
    return !!t && t.t === "op" && t.v === v;
  };
  const fail = (): never => {
    throw new Error("bad expression");
  };

  // expr := term (('+'|'-') term)*
  const expr = (): number => {
    let v = term();
    for (;;) {
      if (isOp("+")) {
        pos++;
        v += term();
      } else if (isOp("-")) {
        pos++;
        v -= term();
      } else return v;
    }
  };
  // term := unary (('*'|'/'|implicit) unary)*
  const startsPrimary = () => {
    const t = peek();
    return !!t && (t.t === "id" || (t.t === "op" && t.v === "(")); // "1 2" is not "1*2"
  };
  const term = (): number => {
    let v = unary();
    for (;;) {
      if (isOp("*")) {
        pos++;
        v *= unary();
      } else if (isOp("/")) {
        pos++;
        v /= unary();
      } else if (startsPrimary()) {
        v *= power(); // implicit multiplication: 2pi, 3(4+1), (a)(b), 2sqrt(3)
      } else return v;
    }
  };
  // unary := ('-'|'+') unary | power   (so -2^2 = -4)
  const unary = (): number => {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return power();
  };
  // power := primary ('^' unary)?   (right associative; the exponent may carry a sign)
  const power = (): number => {
    const base = primary();
    if (isOp("^")) {
      pos++;
      return Math.pow(base, unary());
    }
    return base;
  };
  const primary = (): number => {
    if (++depth > MAX_DEPTH) fail();
    try {
      const t = peek();
      if (!t) return fail();
      if (t.t === "num") {
        pos++;
        return t.v;
      }
      if (t.t === "op" && t.v === "(") {
        pos++;
        const v = expr();
        if (!isOp(")")) fail();
        pos++;
        return v;
      }
      if (t.t === "id") {
        pos++;
        const fn = FUNCS[t.v];
        if (fn) {
          if (isOp("(")) {
            pos++;
            const v = expr();
            if (!isOp(")")) fail();
            pos++;
            return fn(v);
          }
          // "sqrt 3", "ln 2": bind to the next power-level operand
          return fn(power());
        }
        if (t.v in CONSTS) return CONSTS[t.v]!;
        return fail();
      }
      return fail();
    } finally {
      depth--;
    }
  };

  try {
    const v = expr();
    if (pos !== toks.length || !Number.isFinite(v)) return null;
    return v;
  } catch {
    return null;
  }
}

/** Convert simple LaTeX / Unicode maths to the plain syntax safeEval understands (best effort). */
export function latexToExpr(input: string): string {
  let s = input
    .replace(/\\(?:left|right|displaystyle|mathrm|text|textbf|mathbf|boldsymbol)\b/g, "")
    .replace(/\\[,;:! ]|~|\\quad|\\qquad/g, " ")
    .replace(/[$]/g, "")
    .replace(/[−–—]/g, "-")
    .replace(/[×·⋅]/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, " pi ")
    .replace(/√\s*\(([^()]*)\)/g, "sqrt($1)")
    .replace(/√\s*(\d+(?:\.\d+)?)/g, "sqrt($1)")
    .replace(/\\(?:times|cdot)\b/g, "*")
    .replace(/\\div\b/g, "/")
    .replace(/\\pi\b/g, " pi ")
    .replace(/\\(?:dfrac|tfrac)\b/g, "\\frac")
    .replace(/\\(sin|cos|tan|sinh|cosh|tanh|ln|log|exp)\b/g, "$1")
    .replace(/\\sqrt\s*\[3\]\s*\{/g, "cbrt{")
    .replace(/\\sqrt\s*\{/g, "sqrt{")
    .replace(/(\d)\s*x\s*(?=10\s*\^)/g, "$1*"); // "2.5 x 10^3"
  // Rewrite innermost \frac / ^{..} / sqrt{..} first; only then turn leftover "{...}" groups into parentheses.
  for (let n = 0; n < 12; n++) {
    const before = s;
    s = s.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "(($1)/($2))");
    s = s.replace(/\^\s*\{([^{}]*)\}/g, "^($1)");
    s = s.replace(/(sqrt|cbrt)\{([^{}]*)\}/g, "$1($2)");
    if (s === before) break;
  }
  s = s.replace(/\{([^{}]*)\}/g, "($1)");
  return s
    .replace(/\\[a-zA-Z]+/g, " ") // drop any remaining unknown commands (units, labels)
    .replace(/\s+/g, " ")
    .trim();
}

/** Evaluate LaTeX/plain maths text. Null when it is not a closed numeric expression. */
export function evalMath(text: string): number | null {
  return safeEval(latexToExpr(text));
}

/* ----------------------------------------------------------------------------------------- *
 * Answer extraction
 * ----------------------------------------------------------------------------------------- */

/** Remove <think>...</think> blocks (closed, or an unclosed one running to the end). */
export function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<think>[\s\S]*$/i, "").trim();
}

function lastBoxed(text: string): string | null {
  let found: string | null = null;
  const re = /\\boxed\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (i < text.length && depth > 0) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
      i++;
    }
    if (depth === 0) found = text.slice(start, i - 1);
  }
  return found;
}

const MARKERS: RegExp[] = [
  /final\s+answer[ \t]*(?:is)?[ \t]*(?:\*\*)?[ \t]*[:：]?[ \t]*(?:\*\*)?[ \t]*([^\n]*(?:\n\s*\$\$[^\n]*\$\$)?)/gi,
  /(?:^|\n)\s*(?:\*\*)?answer(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*([^\n]+)/gi,
  /the\s+(?:correct\s+)?answer\s+is\s*[:：]?\s*([^\n]+)/gi,
];

/** The text after the last "final answer" style marker, or null. Priority: FINAL ANSWER, \boxed, Answer:. */
export function finalAnswerSpan(raw: string): string | null {
  const text = stripThinking(raw);
  const clean = (s: string) => s.replace(/\*\*/g, "").trim();
  for (const re of [MARKERS[0]!]) {
    let last: string | null = null;
    for (const m of text.matchAll(re)) if (clean(m[1] ?? "")) last = clean(m[1]!);
    if (last) return last;
  }
  const boxed = lastBoxed(text);
  if (boxed) return boxed.trim();
  for (const re of MARKERS.slice(1)) {
    let last: string | null = null;
    for (const m of text.matchAll(re)) if (clean(m[1] ?? "")) last = clean(m[1]!);
    if (last) return last;
  }
  return null;
}

/** Infer the answer kind from a question: options "(A) ... (B) ..." mean option answers. */
export function inferKind(question: string): AnswerKind {
  return /(?:^|\s|\n)\(?A[).]\s[\s\S]*\(?B[).]\s/.test(question) || /\(A\)[\s\S]*\(B\)/.test(question) ? "option" : "numeric";
}

function parseOptions(span: string): string | null {
  const s = span
    .replace(/\\(?:text|textbf|mathrm|mathbf|boxed)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\(?:left|right)/g, "")
    .replace(/[$\\{}]/g, " ")
    .replace(/\band\b|\bor\b|&/gi, " ");
  // Letters only, separated by anything but letters: "(A), (C)", "A C D", "ACD", "A,B".
  const cleaned = s.replace(/[()\[\].,;:*_`]/g, " ").replace(/\s+/g, " ").trim();
  if (/^[A-D]{1,4}$/.test(cleaned.replace(/\s/g, "")) && /^[A-D](?:\s?[A-D]){0,3}$/.test(cleaned)) {
    return [...new Set(cleaned.replace(/\s/g, "").split(""))].sort().join("");
  }
  // "Option (B) is correct", "(B) 6.4 x 10^-34": take the leading standalone options only when short.
  if (span.length <= 80) {
    const letters = [...span.matchAll(/(?:^|[^A-Za-z])\(([A-D])\)/g)].map((m) => m[1]!);
    if (letters.length) return [...new Set(letters)].sort().join("");
    const m = /^(?:option|options|choice)?\s*([A-D])(?![A-Za-z])/i.exec(cleaned);
    if (m && /[A-D]/.test(m[1]!)) return m[1]!.toUpperCase();
  }
  return null;
}

function parseNumber(span: string): number | null {
  // Take what follows the last "=" / "≈" ("x = 4.5 m" -> "4.5 m").
  let s = span.split(/=|≈|\\approx|\\simeq/).pop() ?? span;
  s = s
    .replace(/\\(?:text|textbf|mathrm|mathbf|boxed)\s*\{[^{}]*\}/g, " ")
    .replace(/\\(?:text|mathrm)\b/g, " ")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1") // 1,000 -> 1000
    .replace(/\\%|%/g, " ");
  // 1) the whole thing is a closed expression ("\frac{7}{3}", "2\sqrt{3}", "3 \times 10^{8}")
  const whole = evalMath(s);
  if (whole !== null) return whole;
  // 2) a number (optionally scientific) or simple fraction at the start, ignoring units after it.
  const sci = /(-?\s*\d+(?:\.\d+)?(?:\s*(?:\\times|×|\*|x|·|\\cdot)\s*10\s*\^\s*\{?\s*-?\d+\s*\}?)?)/.exec(s);
  if (sci) {
    const v = evalMath(sci[1]!);
    if (v !== null) return v;
  }
  const plain = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(s.replace(/[−–]/g, "-"));
  return plain ? Number(plain[0]) : null;
}

/** Final answer of a worked solution, or null if none can be parsed. */
export function extractAnswer(text: string, kind?: AnswerKind): ParsedAnswer | null {
  const span = finalAnswerSpan(text);
  if (!span) return null;
  if (kind !== "numeric") {
    const letters = parseOptions(span);
    if (letters) return { kind: "option", value: letters };
    if (kind === "option") return null;
  }
  const n = parseNumber(span);
  if (n === null) return null;
  return { kind: "numeric", value: formatNumber(n), number: n };
}

export function formatNumber(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e12) return String(n);
  return String(Number(n.toPrecision(6)));
}

/* ----------------------------------------------------------------------------------------- *
 * Comparison and scoring
 * ----------------------------------------------------------------------------------------- */

/** Do two numbers agree to about 2 decimal places or 0.5 % relative (rounding noise in a working)? */
export function numbersMatch(a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const big = Math.max(Math.abs(a), Math.abs(b));
  // Absolute 2-decimal slack only makes sense for ordinary magnitudes (not 6.6e-34 vs 6.4e-34).
  if (big >= 0.05 && Math.abs(a - b) <= 0.0051) return true;
  return Math.abs(a - b) <= 0.005 * big;
}

export function answersMatch(a: ParsedAnswer, b: ParsedAnswer): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === "option" ? a.value === b.value : numbersMatch(a.number!, b.number!);
}

export type GoldType = "mcq_single" | "mcq_multiple" | "integer" | "numeric";

/** Score an extracted answer against a gold answer string (JEEBench style). */
export function matchesGold(ans: ParsedAnswer | null, gold: string, type: GoldType): boolean {
  if (!ans) return false;
  if (type === "mcq_single" || type === "mcq_multiple") {
    if (ans.kind !== "option") return false;
    return ans.value === [...new Set(gold.toUpperCase().replace(/[^A-D]/g, "").split(""))].sort().join("");
  }
  if (ans.kind !== "numeric") return false;
  const g = Number(gold);
  if (type === "integer") return Math.abs(ans.number! - g) < 0.01;
  return numbersMatch(ans.number!, g);
}

/* ----------------------------------------------------------------------------------------- *
 * Arithmetic re-computation of equality chains in a solution
 * ----------------------------------------------------------------------------------------- */

export interface ArithmeticCheck {
  checked: number;
  wrong: number;
}

/**
 * Find chains like "A = B = C" where neighbouring parts are closed numeric expressions
 * (no variables or units), recompute each part and count the links that disagree by more
 * than rounding (1.5 % relative or 0.005 absolute). Chains that do not evaluate are skipped,
 * so this only fires on plain arithmetic and never flags what it cannot read.
 */
export function checkArithmetic(text: string): ArithmeticCheck {
  const body = stripThinking(text);
  let checked = 0;
  let wrong = 0;
  for (const line of body.split("\n")) {
    if (line.length > 400 || !/[=≈]|\\approx/.test(line)) continue;
    const parts = line.replace(/\\(?:Rightarrow|implies|therefore)/g, "\n").split("\n");
    for (const part of parts) {
      const segs = part.split(/=|≈|\\approx|\\simeq/).map((x) => x.trim());
      let prev: { v: number; src: string } | null = null;
      for (const seg of segs) {
        const v = seg ? evalMath(seg) : null;
        if (v === null) {
          prev = null;
          continue;
        }
        if (prev && /[+*/^()]|\d\s*-\s*\d|sqrt|cbrt|[a-z]\(/.test(latexToExpr(prev.src + " " + seg))) {
          checked++;
          const tol = Math.max(0.005, 0.015 * Math.max(Math.abs(v), Math.abs(prev.v)));
          if (Math.abs(v - prev.v) > tol) wrong++;
        }
        prev = { v, src: seg };
      }
    }
  }
  return { checked, wrong };
}

/* ----------------------------------------------------------------------------------------- *
 * Self-consistency
 * ----------------------------------------------------------------------------------------- */

/**
 * Confidence model, calibrated on the 60-problem JEEBench sample (scripts/eval/results; re-fit it if
 * the tiers change). Agreement of independent samples is the signal that matters; one sample alone
 * is capped because a single answer carries no evidence.
 */
export const CONFIDENCE = {
  /** One parsable sample, nothing to compare with. */
  single: 0.4,
  /** Added per extra agreeing sample, up to unanimity. */
  agreeBonus: 0.25,
  /** Subtracted for each wrong arithmetic link in the winning working (capped at 2). */
  arithmeticPenalty: 0.2,
  /** Escalate to a stronger tier below this. */
  threshold: 0.7,
} as const;

export interface VerifyOptions {
  kind?: AnswerKind;
  /** Run checkArithmetic on the winning sample. Default true. */
  arithmetic?: boolean;
}

/**
 * Compare the final answers of one or more sampled solutions.
 * - answer: the plurality answer (ties go to the earliest sample).
 * - agreed: two or more samples gave answers and every parsable answer matches.
 * - confidence: from the vote share, number of agreeing samples and arithmetic re-check.
 */
export function verify(samples: string[], opts: VerifyOptions = {}): VerifyResult {
  const kind: AnswerKind = opts.kind ?? "numeric";
  const parsed: { ans: ParsedAnswer; idx: number }[] = [];
  samples.forEach((s, idx) => {
    const ans = extractAnswer(s, kind);
    if (ans) parsed.push({ ans, idx });
  });
  const clusters: { rep: ParsedAnswer; members: number[] }[] = [];
  for (const p of parsed) {
    const c = clusters.find((x) => answersMatch(x.rep, p.ans));
    if (c) c.members.push(p.idx);
    else clusters.push({ rep: p.ans, members: [p.idx] });
  }
  clusters.sort((a, b) => b.members.length - a.members.length || a.members[0]! - b.members[0]!);
  const top = clusters[0];
  const empty: VerifyResult = {
    answer: null,
    winner: null,
    kind,
    agreed: false,
    confidence: 0,
    support: 0,
    parsed: parsed.length,
    samples: samples.length,
    arithmeticErrors: 0,
    arithmeticChecked: 0,
  };
  if (!top) return empty;
  const support = top.members.length;
  const unanimous = clusters.length === 1 && parsed.length >= 2;
  let confidence: number;
  if (parsed.length < 2) {
    confidence = CONFIDENCE.single;
  } else {
    const share = support / samples.length; // unparsable samples count against us
    confidence = share <= 0.5 ? 0.3 * share : CONFIDENCE.single + CONFIDENCE.agreeBonus * (support - 1) + 0.1 * (share === 1 ? 1 : 0);
  }
  let arithmeticErrors = 0;
  let arithmeticChecked = 0;
  if (opts.arithmetic !== false) {
    const a = checkArithmetic(samples[top.members[0]!]!);
    arithmeticErrors = a.wrong;
    arithmeticChecked = a.checked;
    confidence -= CONFIDENCE.arithmeticPenalty * Math.min(2, a.wrong);
  }
  confidence = Math.max(0, Math.min(1, confidence));
  return {
    answer: top.rep.value,
    winner: top.rep,
    kind,
    agreed: unanimous,
    confidence: Math.round(confidence * 100) / 100,
    support,
    parsed: parsed.length,
    samples: samples.length,
    arithmeticErrors,
    arithmeticChecked,
  };
}

/* ----------------------------------------------------------------------------------------- *
 * Solver prompt: the contract between the prompt and extractAnswer(). The eval harness
 * (scripts/eval/run.mjs) and the router's cross-check solves use these exact strings, so the
 * measured accuracy applies to what runs in production.
 * ----------------------------------------------------------------------------------------- */

export const SOLVER_SYSTEM =
  "You are an expert at solving JEE Advanced physics, chemistry and mathematics problems. Solve the problem carefully and concisely, then give the final answer.";

export const ANSWER_FORMAT: Record<GoldType, string> = {
  mcq_single: "Exactly one option is correct. The last line must be `FINAL ANSWER: X` where X is one letter (A, B, C or D).",
  mcq_multiple:
    "One or more options may be correct. The last line must be `FINAL ANSWER: ` followed by ALL correct letters, for example `FINAL ANSWER: ACD`.",
  integer: "The answer is a non-negative integer. The last line must be `FINAL ANSWER: N`, with N a plain integer.",
  numeric: "The answer is a number. The last line must be `FINAL ANSWER: x`, with x a plain decimal number correct to 2 decimal places (no units).",
};

/** Pick the answer-format type for a free-form student question. */
export function inferGoldType(question: string): GoldType {
  if (inferKind(question) === "option") return /one or more|multiple correct|more than one|all (?:the )?correct/i.test(question) ? "mcq_multiple" : "mcq_single";
  return /non-?negative integer|answer is an integer|integer type|single[- ]digit integer/i.test(question) ? "integer" : "numeric";
}

/** [system, user] messages for one independent solve of `question`. */
export function solverMessages(question: string, type: GoldType = inferGoldType(question)): { role: "system" | "user"; content: string }[] {
  return [
    { role: "system", content: SOLVER_SYSTEM },
    { role: "user", content: `${question}\n\n${ANSWER_FORMAT[type]}` },
  ];
}
