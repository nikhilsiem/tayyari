// Cost-aware cascade router for hard JEE Advanced / NEET questions. Policy numbers come from
// scripts/eval/results (see docs/ROUTER.md); change them only with new measurements.
//
// ROUTER_MODE=cascade (default) | simple (the old keyword heuristic, kept as a kill switch).
//
// Cascade, for a typed question that classifyDifficulty() calls "hard":
//   t=0     the FIRST tier starts streaming the tutor answer, and in parallel one or more cheap
//           CHECKER tiers solve the bare question (non-streamed, ~3-5 s, a few paise).
//   stream  the student reads the first answer as it arrives, up to the <<SPEAK>> marker. We hold back
//           only the short spoken summary after the marker.
//   end     verify([first answer, ...checker answers]) from lib/server/verify.ts:
//             - agreement and confidence >= CONFIDENCE.threshold: add a one-line "cross-checked" note and
//               release the held spoken summary. Cost: first tier + checkers only.
//             - disagreement or low confidence: the student has already read the first answer, so we say
//               it is being re-checked and stream the ESCALATION tier's full answer after it. The first
//               answer's spoken summary is dropped, so the student only hears the corrected one.
//             - no usable checker answer in time (waitMs): release the first answer unchecked.
//   The "double check" therefore never delays the first answer. The only extra wait is the part of
//   checker time that exceeds the first tier's streaming time (normally zero), capped by waitMs.
//
// Easy questions, voice mode and photos never enter the cascade (see chooseRoute in llm.ts), so the
// ~2 s path for ordinary doubts is unchanged: classification is a synchronous regex pass.
import { SPEAK_MARKER, type ChatMessage } from "../types";
import type { Provider } from "./llm";
import { classifyDifficulty, type Difficulty } from "./router-classify";
import { answersMatch, CONFIDENCE, extractAnswer, solverMessages, verify, type AnswerKind } from "./verify";

export { classifyDifficulty };
export type { Difficulty };

export type RouterMode = "cascade" | "simple";

export function routerMode(env: Record<string, string | undefined> = process.env): RouterMode {
  return env.ROUTER_MODE?.trim().toLowerCase() === "simple" ? "simple" : "cascade";
}

/* ----------------------------------------------------------------------------------------- *
 * Budget guard (interface only; the quota store is out of scope for this sprint)
 * ----------------------------------------------------------------------------------------- */

export type BudgetDecision =
  /** Run the whole cascade. */
  | { mode: "full" }
  /** Stream the first tier and run the cheap check, but never pay for the escalation tier. */
  | { mode: "no-escalation"; reason: string }
  /** Daily budget used up: answer from the fast conversational model only. */
  | { mode: "fast-only"; reason: string };

export interface BudgetRequest {
  /** Opaque id of the student or device (e.g. a header); undefined for anonymous traffic. */
  studentId?: string;
  difficulty: Difficulty;
  /** Expected INR for the whole cascade (estimateCascadeInr), a measured average, not a bound. */
  estimateInr: number;
}

export interface BudgetGuard {
  /** Called once per hard question before any paid call. May consult a store (Redis, Postgres). */
  authorize(req: BudgetRequest): BudgetDecision | Promise<BudgetDecision>;
  /** Called after the answer with the INR we estimate was spent (tiers used x measured mean cost). */
  record(entry: { studentId?: string; spentInr: number; tiers: string[] }): void | Promise<void>;
}

/** Default: no quota store yet, so everything is allowed. Replace with setBudgetGuard(). */
export const allowAllBudget: BudgetGuard = { authorize: () => ({ mode: "full" }), record: () => undefined };

let guard: BudgetGuard = allowAllBudget;
export function setBudgetGuard(g: BudgetGuard | null): void {
  guard = g ?? allowAllBudget;
}
export function getBudgetGuard(): BudgetGuard {
  return guard;
}

/* ----------------------------------------------------------------------------------------- *
 * Policy
 * ----------------------------------------------------------------------------------------- */

export const POLICY = {
  /** Wait at most this long after the first answer ends for the checkers. */
  waitMs: 8_000,
  /** Cap for the cheap cross-check solve; the conversational model sometimes loops until max_tokens. */
  checkerMaxTokens: 3_000,
  /**
   * Mean INR of one call per model on a hard question, from scripts/eval/results/policy-main.md
   * (Sarvam rupee prices from search snippets, UNVERIFIED; the streamed tiers include ~1.7k tokens of
   * tutor prompt and retrieved notes; the checker mean is for the bare solver prompt).
   */
  meanInr: {
    "glm5.3-flash": 0.06,
    "sarvam-105b-conversations": 0.1,
    "sarvam-105b": 0.29,
    "deepseekv4.1-flash-1017": 0.2,
    "glm5.3": 1.3,
  } as Record<string, number>,
  /** Used for a model that is not in the table (for example an env override). */
  unknownInr: 0.3,
} as const;

/** Which tier streams the tutor answer for hard questions: "flash" (glm5.3-flash, ~4 s) or "deep" (sarvam-105b, ~50 s). */
export function firstTier(env: Record<string, string | undefined> = process.env): "flash" | "deep" {
  return env.ROUTER_FIRST_TIER?.trim().toLowerCase() === "deep" ? "deep" : "flash";
}

export interface CascadePlan {
  difficulty: Difficulty;
  /** Streamed to the student. */
  first: Provider;
  /** Cheap independent solvers run in parallel with `first`. */
  checkers: Provider[];
  /** Stronger tier used only when the check fails. Null disables escalation. */
  escalation: Provider | null;
  waitMs: number;
  threshold: number;
}

const inrOf = (p: { model: string }) => POLICY.meanInr[p.model] ?? POLICY.unknownInr;

/** Expected INR of one cascade (measured means, not a bound). `escalated` adds the stronger tier. */
export function estimateCascadeInr(plan: Pick<CascadePlan, "first" | "checkers" | "escalation">, escalated = false): number {
  return inrOf(plan.first) + plan.checkers.reduce((s, c) => s + inrOf(c), 0) + (escalated && plan.escalation ? inrOf(plan.escalation) : 0);
}

/* ----------------------------------------------------------------------------------------- *
 * Cascade execution
 * ----------------------------------------------------------------------------------------- */

export interface CascadeDeps {
  /** Open a streamed tutor answer (think blocks stripped, non-empty). Rejects on failure. */
  openStream(p: Provider, messages: ChatMessage[]): Promise<AsyncGenerator<string>>;
  /** One non-streamed solve of the bare question; resolves with the answer text. Rejects on failure. */
  solve(p: Provider, messages: ChatMessage[]): Promise<string>;
}

export type CascadeOutcome = "checked" | "escalated" | "escalation-failed" | "unchecked" | "unverifiable" | "no-escalation-budget";

export interface CascadeTrace {
  outcome: CascadeOutcome | "pending";
  confidence?: number;
  firstAnswer?: string | null;
  checkerAnswers?: (string | null)[];
  tiers: string[];
}

export const NOTE_CHECKED = "\n\n_Cross-checked: an independent solve gave the same answer._";
export const NOTE_ESCALATING =
  "\n\n---\n**Double-check.** An independent solve did not match the answer above, so I am working it out again more carefully. The answer below replaces the one above.\n\n";
export const NOTE_ESCALATION_FAILED = "\n\n_I could not finish a second check of this answer, so please verify it yourself or ask me to go through it again._";

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | "timeout"> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<"timeout">((r) => (t = setTimeout(() => r("timeout"), ms)))]).finally(() => clearTimeout(t));
}

/**
 * Stream `first`, run the checkers in parallel, then verify and maybe escalate (see the header comment).
 * `question` is the student's last message; `tutorMessages` is the full tutor prompt for the streamed tiers.
 * Rejects only if the FIRST tier cannot even start, so the caller can use its ordinary fallback.
 */
export async function startCascade(
  plan: CascadePlan,
  tutorMessages: ChatMessage[],
  question: string,
  deps: CascadeDeps,
  opts: { decision?: BudgetDecision; studentId?: string; signal?: AbortSignal; onDone?: (t: CascadeTrace) => void } = {},
): Promise<{ stream: AsyncGenerator<string>; trace: CascadeTrace }> {
  const kind: AnswerKind = plan.difficulty.kind;
  const trace: CascadeTrace = { outcome: "pending", tiers: [plan.first.model] };
  // Checkers start before the first stream opens, so they overlap with it completely.
  const solver = solverMessages(question);
  const checks = plan.checkers.map((p) => {
    trace.tiers.push(p.model);
    return deps.solve(p, solver).then(
      (t) => t,
      () => "",
    );
  });
  const checkersDone = Promise.all(checks);
  let firstStream: AsyncGenerator<string>;
  try {
    firstStream = await deps.openStream(plan.first, tutorMessages);
  } catch (e) {
    void checkersDone; // already swallowed; the fallback path will not use them
    throw e;
  }

  async function* run(): AsyncGenerator<string> {
    let text = "";
    let held = "";
    let pending = "";
    let seenMarker = false;
    const keep = SPEAK_MARKER.length - 1;
    for await (const c of firstStream) {
      text += c;
      if (seenMarker) {
        held += c;
        continue;
      }
      const combined = pending + c;
      const idx = combined.indexOf(SPEAK_MARKER);
      if (idx >= 0) {
        if (idx > 0) yield combined.slice(0, idx);
        held = combined.slice(idx);
        pending = "";
        seenMarker = true;
      } else {
        const cut = Math.max(0, combined.length - keep);
        if (cut > 0) yield combined.slice(0, cut);
        pending = combined.slice(cut);
      }
    }
    if (!seenMarker) {
      // No spoken summary: the held-back tail is still visible answer text, so it goes out BEFORE any note.
      if (pending) yield pending;
      pending = "";
      held = "";
    }
    const finish = (outcome: CascadeOutcome, extra: Partial<CascadeTrace> = {}) => {
      Object.assign(trace, { outcome }, extra);
      opts.onDone?.(trace);
    };

    const firstAns = extractAnswer(text, kind);
    if (!firstAns) {
      // Conceptual or proof-style answer: there is no final answer to compare, so nothing to verify.
      finish("unverifiable", { firstAnswer: null });
      yield held;
      return;
    }
    const waited = await withTimeout(checkersDone, plan.waitMs);
    const checkerTexts = waited === "timeout" ? [] : waited.filter(Boolean);
    const usable = checkerTexts.filter((t) => extractAnswer(t, kind));
    const checkerAnswers = checkerTexts.map((t) => extractAnswer(t, kind)?.value ?? null);
    if (!usable.length) {
      finish("unchecked", { firstAnswer: firstAns.value, checkerAnswers });
      yield held;
      return;
    }
    const v = verify([text, ...usable], { kind });
    const agrees = !!v.winner && answersMatch(firstAns, v.winner);
    if (v.confidence >= plan.threshold && agrees) {
      finish("checked", { confidence: v.confidence, firstAnswer: firstAns.value, checkerAnswers });
      yield NOTE_CHECKED;
      yield held;
      return;
    }
    if (!plan.escalation || opts.decision?.mode === "no-escalation" || opts.signal?.aborted) {
      finish("no-escalation-budget", { confidence: v.confidence, firstAnswer: firstAns.value, checkerAnswers });
      yield held;
      return;
    }
    // The student has read the first answer; show why a second one follows, then stream it.
    trace.tiers.push(plan.escalation.model);
    yield NOTE_ESCALATING;
    try {
      const second = await deps.openStream(plan.escalation, tutorMessages);
      finish("escalated", { confidence: v.confidence, firstAnswer: firstAns.value, checkerAnswers });
      yield* second;
    } catch {
      finish("escalation-failed", { confidence: v.confidence, firstAnswer: firstAns.value, checkerAnswers });
      yield NOTE_ESCALATION_FAILED;
      yield held;
    }
  }
  return { stream: run(), trace };
}

/* ----------------------------------------------------------------------------------------- *
 * Optional tiny LLM tie-break for "borderline" questions (off by default: ROUTER_LLM_CLASSIFIER=1)
 * ----------------------------------------------------------------------------------------- */

export function llmClassifierEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.ROUTER_LLM_CLASSIFIER === "1";
}

export const CLASSIFIER_PROMPT =
  "Classify the student's question. Answer HARD if it is a multi-step quantitative problem (JEE Advanced style: several concepts, long calculation, or tricky options). Answer EASY for conceptual doubts, definitions, short single-formula questions, or study advice. Reply with one word: HARD or EASY.";

export function classifierMessages(question: string): ChatMessage[] {
  return [
    { role: "system", content: CLASSIFIER_PROMPT },
    { role: "user", content: question.slice(0, 1200) },
  ];
}

export function parseClassifierReply(reply: string): "hard" | "easy" {
  return /\bHARD\b/i.test(reply) ? "hard" : "easy";
}
