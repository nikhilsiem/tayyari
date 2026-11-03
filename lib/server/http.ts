// Small helpers shared by the API routes: JSON errors, client IP, in-memory rate limiting, limits.
import { LANGUAGES, type ChatMessage, type ChatRequest, type LanguageCode } from "../types";

export const LIMITS = {
  maxMessages: 30,
  maxMessageChars: 4000,
  maxTotalChars: 24000,
  /** Max decoded image size (bytes) for a photographed question. */
  maxImageBytes: 4 * 1024 * 1024,
  maxTtsChars: 5000,
  /** GET /api/tts/stream: one or two sentences of a voice reply. */
  maxTtsStreamChars: 500,
  maxAudioBytes: 10 * 1024 * 1024,
} as const;

export function jsonError(error: string, status: number, extra?: Record<string, unknown>): Response {
  return Response.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

export function clientIp(req: Request): string {
  const h = req.headers;
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return h.get("x-real-ip") ?? h.get("cf-connecting-ip") ?? "local";
}

type Bucket = { tokens: number; updated: number };
const buckets = new Map<string, Bucket>();

/**
 * Token-bucket rate limit, per process (fine for a single server or a warm serverless instance;
 * use a shared store for multi-instance deployments). Returns true if the request is allowed.
 */
export function rateLimit(key: string, perMinute: number, burst = perMinute): boolean {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: burst, updated: now };
  b.tokens = Math.min(burst, b.tokens + ((now - b.updated) / 60_000) * perMinute);
  b.updated = now;
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (now - v.updated > 10 * 60_000) buckets.delete(k);
  }
  if (b.tokens < 1) {
    buckets.set(key, b);
    return false;
  }
  b.tokens -= 1;
  buckets.set(key, b);
  return true;
}

export function resetRateLimits(): void {
  buckets.clear();
}

export function tooManyRequests(): Response {
  return Response.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "20" } });
}

const CODES = new Set<string>(LANGUAGES.map((l) => l.code));
export function isLanguage(x: unknown): x is LanguageCode {
  return typeof x === "string" && CODES.has(x);
}

/** Approximate decoded size of a base64 data URL. */
export function dataUrlBytes(url: string): number {
  const i = url.indexOf(",");
  const b64 = i >= 0 ? url.slice(i + 1) : url;
  return Math.floor((b64.length * 3) / 4);
}

const EXAMS = new Set(["jee", "neet", "school"]);

/** Validate and normalise the body; returns an error string on failure. */
export function parseChatRequest(body: unknown): ChatRequest | string {
  if (!body || typeof body !== "object") return "invalid_body";
  const b = body as Record<string, unknown>;
  if (!isLanguage(b.language)) return "invalid_language";
  if (!Array.isArray(b.messages) || b.messages.length === 0) return "no_messages";
  if (b.messages.length > LIMITS.maxMessages) return "too_many_messages";
  let total = 0;
  const messages: ChatMessage[] = [];
  for (const raw of b.messages) {
    const m = raw as Record<string, unknown>;
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return "invalid_message";
    if (m.content.length > LIMITS.maxMessageChars) return "message_too_long";
    total += m.content.length;
    const msg: ChatMessage = { role: m.role, content: m.content };
    if (m.image !== undefined && m.image !== null) {
      if (m.role !== "user" || typeof m.image !== "string" || !/^data:image\/(jpeg|jpg|png|webp);base64,/.test(m.image)) return "invalid_image";
      if (dataUrlBytes(m.image) > LIMITS.maxImageBytes) return "image_too_large";
      msg.image = m.image;
    }
    messages.push(msg);
  }
  if (total > LIMITS.maxTotalChars) return "conversation_too_long";
  if (messages[messages.length - 1]!.role !== "user") return "last_message_not_user";
  const exam = typeof b.exam === "string" && EXAMS.has(b.exam) ? (b.exam as ChatRequest["exam"]) : undefined;
  const level = typeof b.level === "string" ? b.level.slice(0, 60) : undefined;
  // Only the most recent image is sent on (older photos are already discussed in text).
  let seenImage = false;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]!.image) {
      if (seenImage) delete messages[i]!.image;
      seenImage = true;
    }
  }
  const mode = b.mode === "voice" ? "voice" : "text";
  return { messages, language: b.language, exam, level, mode };
}

