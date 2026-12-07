// Server-side LLM provider selection and streaming.
//
// - Sarvam chat (SARVAM_API_KEY): OpenAI-compatible POST https://api.sarvam.ai/v1/chat/completions,
//   header `api-subscription-key`, model `sarvam-105b` (text only). Verified against the
//   official `sarvamai@1.1.14` SDK (api/resources/chat/client, auth/HeaderAuthProvider).
// - Reasoning provider (REASONING_API_BASE + REASONING_API_KEY + REASONING_MODEL): any
//   OpenAI-compatible endpoint (e.g. Groq openai/gpt-oss-120b). Used for photos (vision),
//   for "hard" maths/physics when both exist, and as the fallback.
// Both stream SSE `chat.completion.chunk`s. Reasoning traces are dropped: `delta.reasoning_content`
// / `delta.reasoning` are ignored and inline <think>...</think> blocks are stripped.
import type { ChatMessage, ProviderConfig } from "../types";
import { createThinkStripper } from "../prompts";
import { classifyDifficulty, classifierMessages, estimateCascadeInr, firstTier, getBudgetGuard, llmClassifierEnabled, parseClassifierReply, POLICY, routerMode, startCascade } from "./router";
import type { CascadePlan, RouterMode } from "./router";
import { CONFIDENCE } from "./verify";
import { gnaniConfigured, isFreeMode } from "./provider";

export { createThinkStripper };

export const SARVAM_BASE = "https://api.sarvam.ai";

export interface Provider {
  id: "sarvam" | "sarvam-deep" | "sarvam-vision" | "sarvam-flash" | "sarvam-strong" | "reasoning" | "backup";
  url: string;
  model: string;
  headers: Record<string, string>;
  vision: boolean;
  /** Extra body fields for this provider. */
  extra?: Record<string, unknown>;
  /** max_tokens for text answers. Reasoning tiers need room: the trace counts against it. */
  maxTokens?: number;
}

export class LLMError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

/**
 * Sarvam chat. Two flavours, measured on Vigya's real prompt (Nov 2026):
 *  - "fast": sarvam-105b-conversations, no reasoning trace, ~2 s. Default for conversation.
 *  - "deep": sarvam-105b with reasoning_effort "low", ~25 s and ~2k reasoning tokens. Used for hard
 *    problems. Its reasoning counts against max_tokens, so an answer can come back empty; the
 *    caller treats that as a failure and falls back to "fast".
 * reasoning_effort accepts only low | medium | high.
 */
export function sarvamProvider(kind: "fast" | "deep" | "vision" | "flash" | "strong" = "fast"): Provider | null {
  const key = env("SARVAM_API_KEY");
  if (!key || isFreeMode()) return null; // free mode (AI_PROVIDER, default) never calls Sarvam
  if (kind === "flash" || kind === "strong") {
    // Token Factory text tiers of the cascade (measurements: docs/ROUTER.md). "flash" (glm5.3-flash) answers
    // in ~4 s for ~Rs 0.05; "strong" (deepseekv4.1-flash-1017, ~20 s, ~Rs 0.2) is paid for only when the
    // cross-check fails. glm5.3 matched its accuracy at 6x the cost and a 100 s tail, so it is not used.
    return {
      id: kind === "flash" ? "sarvam-flash" : "sarvam-strong",
      url: `${SARVAM_BASE}/v2/chat/completions`,
      model: (kind === "flash" ? env("SARVAM_FLASH_MODEL") : env("SARVAM_STRONG_MODEL")) ?? (kind === "flash" ? "glm5.3-flash" : "deepseekv4.1-flash-1017"),
      headers: { Authorization: `Bearer ${key}` },
      vision: false,
      extra: {},
      maxTokens: 16000,
    };
  }
  if (kind === "vision") {
    // Token Factory (/v2) hosts open models that read images on the same key. Checked Nov 2026:
    // glm5.3-flash, gemma4 and deepseekv4.1-flash-1017 all returned correct answers for an image.
    return {
      id: "sarvam-vision",
      url: `${SARVAM_BASE}/v2/chat/completions`,
      model: env("SARVAM_VISION_MODEL") ?? "glm5.3-flash",
      headers: { Authorization: `Bearer ${key}` },
      vision: true,
      extra: {},
    };
  }
  const base = { url: `${SARVAM_BASE}/v1/chat/completions`, headers: { "api-subscription-key": key }, vision: false };
  if (kind === "deep") {
    return {
      ...base,
      id: "sarvam-deep",
      model: env("SARVAM_REASONING_MODEL") ?? "sarvam-105b",
      extra: { reasoning_effort: env("SARVAM_REASONING_EFFORT") ?? "low" },
      maxTokens: 16000,
    };
  }
  return { ...base, id: "sarvam", model: env("SARVAM_CHAT_MODEL") ?? "sarvam-105b-conversations", extra: {} };
}

/** REASONING_VISION=true/false wins; otherwise assume vision unless the model is a known text-only family. */
export function reasoningVision(model: string): boolean {
  const flag = env("REASONING_VISION");
  if (flag) return flag !== "false";
  return !/gpt-oss|deepseek|qwq|\br1\b|kimi-k2|mixtral|llama-3\.[0-3]-|llama3-/i.test(model);
}

export function reasoningProvider(): Provider | null {
  const base = env("REASONING_API_BASE");
  const key = env("REASONING_API_KEY");
  const model = env("REASONING_MODEL");
  if (!base || !key || !model) return null;
  return {
    id: "reasoning",
    url: `${base.replace(/\/+$/, "")}/chat/completions`,
    model,
    headers: { Authorization: `Bearer ${key}` },
    vision: reasoningVision(model),
    // gpt-oss reasons before answering and the trace counts against max_tokens: keep it short.
    ...(isFreeMode() && /gpt-oss/i.test(model) ? { extra: { reasoning_effort: env("REASONING_EFFORT") ?? "low" } } : {}),
  };
}

/**
 * Photo questions when the chat model is text-only: REASONING_VISION_MODEL on the same endpoint and key
 * (e.g. Groq qwen/qwen3.8-27b next to openai/gpt-oss-120b). Used only for messages with an image.
 */
export function reasoningVisionProvider(): Provider | null {
  const r = reasoningProvider();
  const model = env("REASONING_VISION_MODEL");
  if (r?.vision) return r;
  if (!r || !model) return null;
  return { id: "reasoning", url: r.url, headers: r.headers, model, vision: true };
}

/**
 * Backup provider, tried last when every routed provider refused or failed (a 429 from a free or busy tier is the
 * common case). Any OpenAI-compatible endpoint: BACKUP_API_BASE + BACKUP_API_KEY + BACKUP_MODEL, plus
 * BACKUP_VISION_MODEL for photos when BACKUP_MODEL cannot read images. Or LLM_BACKUP=sarvam to fall back to Sarvam
 * chat (SARVAM_API_KEY) even in free mode. Neither set: no backup, as before.
 */
export function backupProvider(withImage = false): Provider | null {
  const base = env("BACKUP_API_BASE");
  const key = env("BACKUP_API_KEY");
  const model = env("BACKUP_MODEL");
  if (base && key && model) {
    const visionModel = env("BACKUP_VISION_MODEL");
    const sees = reasoningVision(model);
    if (withImage && !sees && !visionModel) return null;
    return {
      id: "backup",
      url: `${base.replace(/\/+$/, "")}/chat/completions`,
      model: withImage && !sees ? visionModel! : model,
      headers: { Authorization: `Bearer ${key}` },
      vision: withImage || sees,
      ...(/gpt-oss/i.test(model) && !(withImage && !sees) ? { extra: { reasoning_effort: env("REASONING_EFFORT") ?? "low" } } : {}),
    };
  }
  const sarvamKey = env("SARVAM_API_KEY");
  if (env("LLM_BACKUP") === "sarvam" && sarvamKey) {
    if (withImage) {
      return { id: "backup", url: `${SARVAM_BASE}/v2/chat/completions`, model: env("SARVAM_VISION_MODEL") ?? "glm5.3-flash", headers: { Authorization: `Bearer ${sarvamKey}` }, vision: true, extra: {} };
    }
    return { id: "backup", url: `${SARVAM_BASE}/v1/chat/completions`, model: env("SARVAM_CHAT_MODEL") ?? "sarvam-105b-conversations", headers: { "api-subscription-key": sarvamKey }, vision: false, extra: {} };
  }
  return null;
}

export function getProviderConfig(): ProviderConfig {
  const reasoning = reasoningVisionProvider() ?? reasoningProvider();
  if (isFreeMode()) {
    const speech = gnaniConfigured();
    return { serverLLM: !!reasoning, serverSTT: speech, serverTTS: speech, vision: !!reasoning?.vision };
  }
  const sarvam = !!env("SARVAM_API_KEY");
  return {
    serverLLM: sarvam || !!reasoning,
    serverSTT: sarvam,
    serverTTS: sarvam,
    vision: !!reasoning?.vision || sarvam,
  };
}

const HARD_PATTERNS: RegExp[] = [
  /\b(jee\s*adv(anced)?|olympiad|irodov|prove|derive|derivation|integrat\w*|differentiat\w*|limit|matrix|matrices|determinant|vector|complex number|probability|permutation|combination|binomial|calculus|rotational|moment of inertia|torque|angular momentum|electromagnetic induction|kinematics|projectile|thermodynamics|wave optics|interference|diffraction|capacitor|circuit|kirchhoff|equilibrium constant|electrochem\w*|kinetics)\b/i,
  /[∫∑√∂∞≤≥≠πθ]|\\(int|sum|frac|sqrt|lim|vec)\b|\^\s*\d|d[xy]\/d[xyt]/,
];

/** Simple heuristic: long or calculus-heavy maths/physics problems go to the reasoning model. */
export function isHardQuery(text: string): boolean {
  if (!text) return false;
  const digits = (text.match(/\d/g) ?? []).length;
  const hits = HARD_PATTERNS.filter((r) => r.test(text)).length;
  return hits >= 2 || (hits >= 1 && (text.length > 220 || digits >= 6));
}

export interface Route {
  primary: Provider;
  fallback: Provider | null;
  /** True when the request has an image but no vision provider exists; images are dropped. */
  imagesDropped: boolean;
  /** Set when the cascade router took the question: stream `primary`, cross-check, maybe escalate. */
  plan?: CascadePlan;
  /** Rule-based difficulty of the last user message (cascade mode only). */
  difficulty?: import("./router").Difficulty;
}

export interface RouteOptions {
  /** Voice mode: speed beats depth on a call, so always the fast model first (except photos). */
  voice?: boolean;
  /** Overrides ROUTER_MODE. */
  mode?: RouterMode;
  /** Treat a "borderline" question as hard (the optional LLM tie-break said so). */
  forceHard?: boolean;
}

// Free mode: sarvamProvider() is null, so fast/deep/vision/flash are all null and every branch below
// degrades to the single reasoning provider (no cascade plan, no cross-check calls, images dropped
// unless that provider can see them).
export function chooseRoute(messages: ChatMessage[], opts: RouteOptions = {}): Route | null {
  const fast = sarvamProvider("fast");
  const deep = sarvamProvider("deep");
  const reasoning = reasoningProvider();
  if (!fast && !reasoning) return null;
  const hasImage = messages.some((m) => m.role === "user" && !!m.image);
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  // Photos: Sarvam's hosted vision model first (same key, no extra setup), then the optional
  // reasoning provider if it can see images. Photos never enter the cascade.
  const vision = sarvamProvider("vision");
  if (hasImage && vision) return { primary: vision, fallback: reasoningVisionProvider(), imagesDropped: false };
  const reasoningSees = reasoningVisionProvider();
  if (hasImage && reasoningSees) return { primary: reasoningSees, fallback: fast, imagesDropped: false };
  const imagesDropped = hasImage;
  // Voice: speed beats depth on a call, so the fast model always answers first.
  if (opts.voice && fast) return { primary: fast, fallback: reasoning, imagesDropped };

  if ((opts.mode ?? routerMode()) === "cascade") {
    const difficulty = classifyDifficulty(lastUser);
    const hard = difficulty.level === "hard" || (difficulty.level === "borderline" && !!opts.forceHard);
    if (!hard) {
      if (fast) return { primary: fast, fallback: reasoning, imagesDropped, difficulty };
      return { primary: reasoning!, fallback: null, imagesDropped, difficulty };
    }
    const flashFirst = firstTier() === "flash";
    const first = flashFirst ? sarvamProvider("flash") : deep;
    // The checker must be a different model family from the first tier and finish before it does.
    const checker = flashFirst && fast ? { ...fast, maxTokens: POLICY.checkerMaxTokens } : sarvamProvider("flash");
    if (fast && first && checker) {
      const plan: CascadePlan = {
        difficulty,
        first,
        checkers: [checker],
        // A configured external reasoning provider (e.g. Groq) is the escalation tier; otherwise Sarvam's strongest.
        escalation: reasoning ?? sarvamProvider("strong"),
        waitMs: POLICY.waitMs,
        threshold: CONFIDENCE.threshold,
      };
      return { primary: first, fallback: fast, imagesDropped, plan, difficulty };
    }
    if (fast && reasoning) return { primary: reasoning, fallback: fast, imagesDropped, difficulty };
    return fast ? { primary: fast, fallback: null, imagesDropped, difficulty } : { primary: reasoning!, fallback: null, imagesDropped, difficulty };
  }

  // ROUTER_MODE=simple: the original keyword heuristic.
  const hard = isHardQuery(lastUser);
  if (fast && reasoning) {
    return hard ? { primary: reasoning, fallback: fast, imagesDropped } : { primary: fast, fallback: reasoning, imagesDropped };
  }
  if (fast && deep) {
    return hard ? { primary: deep, fallback: fast, imagesDropped } : { primary: fast, fallback: null, imagesDropped };
  }
  return { primary: reasoning!, fallback: null, imagesDropped };
}

type OpenAIContent = string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[];

export function toOpenAIMessages(messages: ChatMessage[], allowImages: boolean): { role: string; content: OpenAIContent }[] {
  return messages.map((m) => {
    if (m.role === "user" && m.image) {
      if (allowImages) {
        return {
          role: m.role,
          content: [
            { type: "text", text: m.content || "Please solve the question in this photo." },
            { type: "image_url", image_url: { url: m.image } },
          ],
        };
      }
      return {
        role: m.role,
        content: `${m.content}\n\n[The student attached a photo of a question, but photo reading is not available right now. Kindly ask them to type the question.]`,
      };
    }
    return { role: m.role, content: m.content };
  });
}

/** Voice replies are 1-4 spoken sentences plus brief notes; a low cap keeps them short and fast. */
export const VOICE_MAX_TOKENS = 600;
/** Reasoning models (gpt-oss) spend part of the cap on the trace, so voice replies need more room. */
export const REASONING_VOICE_MAX_TOKENS = 2000;

export function buildRequestBody(p: Provider, messages: ChatMessage[], maxTokens = p.maxTokens ?? 4096, temperature = 0.4): Record<string, unknown> {
  return {
    model: p.model,
    messages: toOpenAIMessages(messages, p.vision),
    stream: true,
    temperature,
    max_tokens: maxTokens,
    ...(p.extra ?? {}),
  };
}

/** Parse an OpenAI-style SSE byte stream into content deltas (reasoning fields ignored). */
export async function* parseSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const handle = function* (line: string): Generator<string, boolean> {
    const t = line.trim();
    if (!t.startsWith("data:")) return false;
    const data = t.slice(5).trim();
    if (data === "[DONE]") return true;
    try {
      const json = JSON.parse(data);
      const c = json?.choices?.[0]?.delta?.content;
      if (typeof c === "string" && c) yield c;
    } catch {
      /* ignore keep-alives and malformed lines */
    }
    return false;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) if (yield* handle(line)) return;
    }
    if (buffer) yield* handle(buffer);
  } finally {
    reader.releaseLock();
  }
}

export interface StreamChatOptions {
  signal?: AbortSignal;
  /** "voice": fast model, VOICE_MAX_TOKENS, slightly warmer temperature. */
  mode?: "text" | "voice";
  /** Opaque student or device id for the per-student daily budget guard (see setBudgetGuard). */
  studentId?: string;
  /** Called once when a cascade finishes, with what happened (checked, escalated, ...). For logs and metrics. */
  onCascade?: (t: import("./router").CascadeTrace) => void;
}

async function openStream(p: Provider, messages: ChatMessage[], opts: StreamChatOptions): Promise<ReadableStream<Uint8Array>> {
  const signal = opts.signal;
  const voice = opts.mode === "voice";
  const timeout = AbortSignal.timeout(90_000);
  const res = await fetch(p.url, {
    method: "POST",
    headers: { ...p.headers, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(voice ? buildRequestBody(p, messages, p.id === "reasoning" && isFreeMode() ? REASONING_VOICE_MAX_TOKENS : VOICE_MAX_TOKENS, 0.5) : buildRequestBody(p, messages)),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new LLMError(`${p.id} chat failed: ${res.status} ${detail.slice(0, 300)}`, res.status === 429 ? 429 : 502);
  }
  return res.body;
}

/** One non-streamed completion (used for the cascade's cross-check solves and the classifier). */
export async function completeText(p: Provider, messages: ChatMessage[], opts: { signal?: AbortSignal; maxTokens?: number; timeoutMs?: number } = {}): Promise<string> {
  const timeout = AbortSignal.timeout(opts.timeoutMs ?? 90_000);
  const res = await fetch(p.url, {
    method: "POST",
    headers: { ...p.headers, "Content-Type": "application/json" },
    body: JSON.stringify({ ...buildRequestBody(p, messages, opts.maxTokens ?? p.maxTokens ?? 4096, 0.3), stream: false }),
    signal: opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout,
  });
  if (!res.ok) throw new LLMError(`${p.id} completion failed: ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`, res.status === 429 ? 429 : 502);
  const json = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const content = json?.choices?.[0]?.message?.content;
  const s = createThinkStripper();
  return typeof content === "string" ? s.push(content) + s.flush() : "";
}

/** Tiny HARD/EASY call for borderline questions. Any failure or timeout means "easy". */
async function llmIsHard(question: string, signal?: AbortSignal): Promise<boolean> {
  const p = sarvamProvider("fast");
  if (!p) return false;
  try {
    return parseClassifierReply(await completeText(p, classifierMessages(question), { signal, maxTokens: 8, timeoutMs: 1500 })) === "hard";
  } catch {
    return false;
  }
}

async function openAnswerStream(p: Provider, messages: ChatMessage[], opts: StreamChatOptions): Promise<AsyncGenerator<string>> {
  const body = await openStream(p, messages, opts);
  const stream = await nonEmpty(stripThink(parseSSE(body)));
  if (!stream) throw new LLMError(`${p.id} returned no answer text`, 502);
  return stream;
}

/**
 * Stream an answer as plain text. Tries the primary provider and, if it fails before
 * streaming starts, the fallback. Throws LLMError if no provider is configured or all fail.
 * In ROUTER_MODE=cascade, hard typed questions go through lib/server/router.ts: the first tier
 * streams while a cheap tier cross-checks, and a stronger tier is used only if the check fails.
 */
export async function streamChat(
  messages: ChatMessage[],
  opts: StreamChatOptions = {},
): Promise<{ provider: Provider; stream: AsyncGenerator<string> }> {
  const voice = opts.mode === "voice";
  let route = chooseRoute(messages, { voice });
  if (!route) throw new LLMError("no_server_llm", 503);
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  if (!voice && route.difficulty?.level === "borderline" && llmClassifierEnabled() && (await llmIsHard(lastUser, opts.signal))) {
    route = chooseRoute(messages, { voice, forceHard: true }) ?? route;
  }
  let lastErr: unknown;
  let candidates: (Provider | null)[] = [route.primary, route.fallback];
  const plan = route.plan;
  if (plan) {
    const guard = getBudgetGuard();
    const decision = await guard.authorize({ studentId: opts.studentId, difficulty: plan.difficulty, estimateInr: estimateCascadeInr(plan) });
    if (decision.mode === "fast-only" && route.fallback) {
      candidates = [route.fallback]; // daily budget used up: the fast model only
    } else {
      try {
        const { stream, trace } = await startCascade(
          plan,
          messages,
          lastUser,
          { openStream: (p, m) => openAnswerStream(p, m, opts), solve: (p, m) => completeText(p, m, { signal: opts.signal, timeoutMs: 60_000 }) },
          {
            decision,
            studentId: opts.studentId,
            signal: opts.signal,
            onDone: (t) => {
              console.info("[router]", JSON.stringify({ outcome: t.outcome, confidence: t.confidence, tiers: t.tiers }));
              opts.onCascade?.(t);
              void Promise.resolve(guard.record({ studentId: opts.studentId, spentInr: estimateCascadeInr(plan, t.outcome === "escalated"), tiers: t.tiers })).catch(() => undefined);
            },
          },
        );
        return { provider: plan.first, stream };
      } catch (e) {
        lastErr = e; // the first tier could not start: answer from the fast model instead
        candidates = [route.fallback];
      }
    }
  }
  // The backup goes last, once, unless a routed provider already is the same model at the same endpoint.
  const hasImage = messages.some((m) => m.role === "user" && !!m.image);
  const backup = backupProvider(hasImage);
  if (backup && !candidates.some((c) => c && c.url === backup.url && c.model === backup.model)) candidates = [...candidates, backup];
  for (const p of candidates) {
    if (!p) continue;
    try {
      return { provider: p, stream: await openAnswerStream(p, messages, opts) };
    } catch (e) {
      lastErr = e;
      if (opts.signal?.aborted) break;
      console.warn("[llm] failover", JSON.stringify({ from: p.id, model: p.model, status: e instanceof LLMError ? e.status : 0 }));
    }
  }
  throw lastErr instanceof LLMError ? lastErr : new LLMError(String((lastErr as Error)?.message ?? lastErr));
}

/**
 * Wait for the first piece of answer text. Returns null if the stream ends without any, so the
 * caller can try the fallback provider instead of sending the student an empty reply.
 */
export async function nonEmpty(src: AsyncGenerator<string>): Promise<AsyncGenerator<string> | null> {
  let first: IteratorResult<string>;
  do {
    first = await src.next();
  } while (!first.done && !first.value);
  if (first.done) return null;
  const head = first.value;
  return (async function* () {
    yield head;
    yield* src;
  })();
}

async function* stripThink(src: AsyncGenerator<string>): AsyncGenerator<string> {
  const s = createThinkStripper();
  for await (const c of src) {
    const out = s.push(c);
    if (out) yield out;
  }
  const rest = s.flush();
  if (rest) yield rest;
}
