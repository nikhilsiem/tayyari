// Cheap, synchronous difficulty classifier for the cascade router. Pure rules, 0 ms, no network.
// The optional tiny LLM tie-break lives in router.ts (it is off by default; see docs/ROUTER.md).
import { inferKind, type AnswerKind } from "./verify";

export interface Difficulty {
  /** "hard": worth a reasoning tier plus a cross-check. "borderline": rules cannot tell. */
  level: "easy" | "borderline" | "hard";
  score: number;
  kind: AnswerKind;
  reasons: string[];
}

/** Score at or above which a question counts as a hard problem. */
export const HARD_SCORE = 4;
/** Score at or above which the optional LLM tie-break is consulted. */
export const BORDERLINE_SCORE = 3;

const JEE_ADV =
  /\b(jee\s*adv(?:anced)?|iit[\s-]*jee|olympiad|irodov|one or more options?(?: is| are)? correct|multiple correct|non-?negative integer|correct up to the 2nd decimal|upto the 2nd decimal|correct to (?:the )?2nd decimal|single digit integer)\b/i;
const SOLVE_VERB =
  /\b(find|calculate|compute|determine|evaluate|solve|prove|show that|how many|what is the value|value of|minimum|maximum|the number of|then the|is equal to|nikalo|nikaalo|nikal|calculate karo|hal karo|karo|batao)\b/i;
const MATH_TOPIC =
  /\b(integral|integrat\w*|differentiat\w*|derivative|limit|matrix|matrices|determinant|vector|complex number|probability|permutation|combination|binomial|series|locus|ellipse|hyperbola|parabola|rotational|moment of inertia|torque|angular momentum|induction|projectile|thermodynamic\w*|adiabatic|interference|diffraction|capacitor|kirchhoff|equilibrium constant|electrochem\w*|kinetics|rate constant|oxidation|normality|molality|enthalpy|entropy|orbital|hybridi[sz]ation|isomer\w*|stereo\w*|coordination|crystal|lattice)\b/i;
const MATH_SYMBOLS = /[∫∑√∂∞≤≥≠πθλμω]|\\(?:int|sum|frac|sqrt|lim|vec|hat|partial|theta|lambda|omega|mathrm|begin)\b|\^\s*\{?-?\d|d[xyt]\/d[xyt]/;
const MULTI_STEP = /\b(such that|given that|hence|then find|and then|after that|subsequently|respectively|in the limit|at equilibrium|when the|let\s+\w+\s+be)\b/i;
const CONCEPTUAL =
  /\b(explain|why|define|definition|difference between|differentiate between|meaning of|what is|what are|kya hai|kya hota|kyun|kyon|samjhao|samjha|introduce|tell me about|notes|summary|revise|revision|difference|example of|name the|state the|list)\b/i;
const OPTIONS = /\(A\)[\s\S]*\(B\)[\s\S]*\(C\)/;

/** Classify one student message. All thresholds are exported so they can be tuned from eval data. */
export function classifyDifficulty(text: string): Difficulty {
  const t = (text ?? "").trim();
  const reasons: string[] = [];
  let score = 0;
  const add = (n: number, why: string) => {
    score += n;
    reasons.push(`${n > 0 ? "+" : ""}${n} ${why}`);
  };
  const kind = inferKind(t);
  if (!t) return { level: "easy", score: 0, kind, reasons: ["empty"] };

  const numbers = (t.match(/\d+(?:\.\d+)?/g) ?? []).length;
  const solve = SOLVE_VERB.test(t);
  const conceptual = CONCEPTUAL.test(t);
  if (JEE_ADV.test(t)) add(3, "JEE Advanced / olympiad wording");
  if (solve && numbers >= 3) add(2, "quantitative problem (verb + 3 or more numbers)");
  else if (solve && numbers >= 2 && t.length > 160) add(1, "quantitative problem (2 numbers, long)");
  if (t.length > 600) add(2, "very long statement");
  else if (t.length > 300) add(1, "long statement");
  if (MATH_TOPIC.test(t)) add(1, "advanced topic keyword");
  if ((t.match(/\$/g) ?? []).length >= 6) add(1, "LaTeX-heavy statement");
  if (MATH_SYMBOLS.test(t)) add(1, "LaTeX or maths symbols");
  if (OPTIONS.test(t) && t.length > 200) add(1, "multiple-choice with long stem");
  if (MULTI_STEP.test(t)) add(1, "multi-step wording");
  // Words like "why" or "list" also occur inside long exam problems, so only short messages count as conceptual.
  if (t.length < 220 && conceptual && !solve) add(-3, "conceptual question");
  else if (t.length < 220 && conceptual && numbers < 3) add(-1, "conceptual wording");
  if (t.length < 80) add(-2, "short message");
  else if (t.length < 140 && numbers < 3) add(-1, "short, few numbers");

  const level = score >= HARD_SCORE ? "hard" : score >= BORDERLINE_SCORE ? "borderline" : "easy";
  return { level, score, kind, reasons };
}
