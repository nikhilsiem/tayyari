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

export { createThinkStripper };

export const SARVAM_BASE = "https://api.sarvam.ai";

export interface Provider {
  id: "sarvam" | "sarvam-deep" | "sarvam-vision" | "reasoning";
  url: string;
  model: string;
  headers: Record<string, string>;
  vision: boolean;
  /** Extra body fields for this provider. */
  extra?: Record<string, unknown>;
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
export function sarvamProvider(kind: "fast" | "deep" | "vision" = "fast"): Provider | null {
  const key = env("SARVAM_API_KEY");
  if (!key) return null;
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
  };
}

export function getProviderConfig(): ProviderConfig {
  const sarvam = !!env("SARVAM_API_KEY");
  const reasoning = reasoningProvider();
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
}

export interface RouteOptions {
  /** Voice mode: speed beats depth on a call, so always the fast model first (except photos). */
  voice?: boolean;
}

export function chooseRoute(messages: ChatMessage[], opts: RouteOptions = {}): Route | null {
  const fast = sarvamProvider("fast");
  const deep = sarvamProvider("deep");
  const reasoning = reasoningProvider();
  if (!fast && !reasoning) return null;
  const hasImage = messages.some((m) => m.role === "user" && !!m.image);
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  // Photos: Sarvam's hosted vision model first (same key, no extra setup), then the optional
  // reasoning provider if it can see images.
  const vision = sarvamProvider("vision");
  if (hasImage && vision) return { primary: vision, fallback: reasoning?.vision ? reasoning : null, imagesDropped: false };
  if (hasImage && reasoning?.vision) return { primary: reasoning, fallback: fast, imagesDropped: false };
  const imagesDropped = hasImage;
  if (opts.voice && fast) return { primary: fast, fallback: reasoning, imagesDropped };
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

export function buildRequestBody(p: Provider, messages: ChatMessage[], maxTokens = 4096, temperature = 0.4): Record<string, unknown> {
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
}

async function openStream(p: Provider, messages: ChatMessage[], opts: StreamChatOptions): Promise<ReadableStream<Uint8Array>> {
  const signal = opts.signal;
  const voice = opts.mode === "voice";
  const timeout = AbortSignal.timeout(90_000);
  const res = await fetch(p.url, {
    method: "POST",
    headers: { ...p.headers, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(voice ? buildRequestBody(p, messages, VOICE_MAX_TOKENS, 0.5) : buildRequestBody(p, messages)),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new LLMError(`${p.id} chat failed: ${res.status} ${detail.slice(0, 300)}`, res.status === 429 ? 429 : 502);
  }
  return res.body;
}

/**
 * Stream an answer as plain text. Tries the primary provider and, if it fails before
 * streaming starts, the fallback. Throws LLMError if no provider is configured or all fail.
 */
export async function streamChat(
  messages: ChatMessage[],
  opts: StreamChatOptions = {},
): Promise<{ provider: Provider; stream: AsyncGenerator<string> }> {
  const route = chooseRoute(messages, { voice: opts.mode === "voice" });
  if (!route) throw new LLMError("no_server_llm", 503);
  let lastErr: unknown;
  for (const p of [route.primary, route.fallback]) {
    if (!p) continue;
    try {
      const body = await openStream(p, messages, opts);
      const stream = await nonEmpty(stripThink(parseSSE(body)));
      if (!stream) throw new LLMError(`${p.id} returned no answer text`, 502);
      return { provider: p, stream };
    } catch (e) {
      lastErr = e;
      if (opts.signal?.aborted) break;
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
