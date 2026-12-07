// Browser-only: ask Vigya. Streams from /api/chat; on 503/502, a provider 429 (llm_busy) or a network error falls back to
// the on-device model (webllm.ts).
import { detectLanguage } from "../language-detect";
import { SPEAK_MARKER, type ChatRequest } from "../types";
import { buildMessages, splitSpeak } from "../prompts";
import { currentTeacher } from "./current-teacher";
import { studentHeaders } from "./simli";
import { chatWebLLM, hasWebGPU, type WebLLMProgress } from "./webllm";

export type AnswerSource = "server" | "webllm";

export interface AskOptions {
  /**
   * Called for every streamed chunk. `delta` is the raw new text; `display` is the full
   * answer-so-far with the <<SPEAK>> marker and spoken summary hidden (render this).
   */
  onToken?: (delta: string, display: string) => void;
  /** Fired once, when it is known which backend is answering. */
  onSource?: (source: AnswerSource) => void;
  /** Fired once with where the answer came from (server only). */
  onGrounding?: (g: Grounding) => void;
  /** On-device model download/compile progress (only when falling back to WebLLM). */
  onModelProgress?: (p: WebLLMProgress) => void;
  signal?: AbortSignal;
}

/** Where an answer came from (server headers X-Brightor-Grounding / X-Brightor-Sources). */
export interface Grounding {
  kind: "own" | "syllabus" | "check";
  sources: string[];
}

/** Parse the grounding headers of a /api/chat response (absent on older servers and the on-device fallback). */
export function groundingFromHeaders(h: Headers): Grounding | undefined {
  const kind = h.get("X-Brightor-Grounding");
  if (kind !== "own" && kind !== "syllabus" && kind !== "check") return undefined;
  let sources: string[] = [];
  try {
    const v = JSON.parse(decodeURIComponent(h.get("X-Brightor-Sources") ?? "%5B%5D")) as unknown;
    if (Array.isArray(v)) sources = v.filter((x): x is string => typeof x === "string").slice(0, 3);
  } catch {}
  return { kind, sources };
}

export interface VigyaAnswer {
  display: string;
  speak: string;
  source: AnswerSource;
  grounding?: Grounding;
}

export class VigyaError extends Error {
  constructor(
    /** "rate_limited" | "bad_request" | "offline_unavailable" | "aborted" | "server_error" */
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

/** Hide the marker (and anything after it) from text being shown while it streams. */
export function visiblePart(full: string): string {
  const i = full.indexOf(SPEAK_MARKER);
  if (i >= 0) return full.slice(0, i).trimEnd();
  // Hold back a partially-streamed marker such as "<<SPE".
  for (let n = Math.min(SPEAK_MARKER.length - 1, full.length); n > 0; n--) {
    if (SPEAK_MARKER.startsWith(full.slice(-n))) return full.slice(0, -n);
  }
  return full;
}

async function tryServer(req: ChatRequest, opts: AskOptions): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...studentHeaders() },
      body: JSON.stringify(req),
      signal: opts.signal,
    });
  } catch (e) {
    if (opts.signal?.aborted) throw new VigyaError("aborted");
    return null; // network error -> fallback
  }
  if (res.status === 503 || res.status === 502 || res.status === 504) return null;
  if (res.status === 429) {
    // The model provider is out of quota (e.g. a free tier): answer on-device instead of a dead end.
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (body.error === "llm_busy") return null;
    if (body.error === "daily_limit") throw new VigyaError("daily_limit", "Today's question limit is reached.");
    throw new VigyaError("rate_limited", "Too many questions at once. Please wait a few seconds.");
  }
  if (res.status === 401) {
    // Pilot access code missing or expired: go and enter it.
    if (typeof window !== "undefined") window.location.assign("/join");
    throw new VigyaError("pilot_required", "Pilot access code needed.");
  }
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new VigyaError(res.status === 400 ? "bad_request" : "server_error", body.error ?? `HTTP ${res.status}`);
  }
  opts.onSource?.("server");
  const g = groundingFromHeaders(res.headers);
  if (g) opts.onGrounding?.(g);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const delta = decoder.decode(value, { stream: true });
      if (!delta) continue;
      full += delta;
      opts.onToken?.(delta, visiblePart(full));
    }
  } catch (e) {
    if (opts.signal?.aborted) throw new VigyaError("aborted");
    if (!full) return null; // died before any text: let the fallback try
  }
  full += decoder.decode();
  if (!full.trim()) return null;
  return full;
}

/**
 * Ask Vigya a question. Resolves with the text to display (markdown + LaTeX) and the short
 * plain-language text to speak.
 */
export async function askVigya(req: ChatRequest, opts: AskOptions = {}): Promise<VigyaAnswer> {
  // Reply in the language the student just used (the server does the same; this covers the on-device fallback).
  const last = req.messages[req.messages.length - 1];
  if (last?.role === "user") req = { ...req, language: detectLanguage(last.content, req.language) };
  let grounding: Grounding | undefined;
  const server = await tryServer(req, { ...opts, onGrounding: (g) => ((grounding = g), opts.onGrounding?.(g)) });
  if (server !== null) return { ...splitSpeak(server), source: "server", grounding };

  if (!(await hasWebGPU())) {
    throw new VigyaError(
      "offline_unavailable",
      "Vigya's server is not available and this browser has no WebGPU for the on-device tutor.",
    );
  }
  opts.onSource?.("webllm");
  // Small on-device models are weak in Indic languages: steps in English, spoken summary in the chosen language.
  const tc = currentTeacher();
  const messages = buildMessages(req, undefined, { stepsInEnglish: true, teacher: { name: tc.name, gender: tc.gender, subjects: tc.subjects, style: tc.style } });
  let full = "";
  try {
    full = await chatWebLLM(messages, {
      signal: opts.signal,
      onProgress: opts.onModelProgress,
      onToken: (delta) => {
        full += delta;
        opts.onToken?.(delta, visiblePart(full));
      },
    });
  } catch (e) {
    if (opts.signal?.aborted || (e as Error)?.name === "AbortError") throw new VigyaError("aborted");
    throw new VigyaError("offline_unavailable", (e as Error)?.message);
  }
  return { ...splitSpeak(full), source: "webllm" };
}
