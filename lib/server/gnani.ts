// Gnani (Vachana) speech, used in free mode (AI_PROVIDER=free, see provider.ts). Verified against docs.gnani.ai:
//   base https://api.vachana.ai, header `X-API-Key-ID`.
//   STT: POST /stt/v3 multipart {audio_file, language_code, model:"prisma-v3.0", format} -> {transcript, detected_language_code}.
//        wav/mp3/ogg/flac/aac/m4a, at most 30 s (WebM is not listed).
//   TTS: POST /api/v1/tts/inference JSON {text, voice, model, language, speed, audio_config} -> binary audio.
//        Container mp3 -> audio/mpeg. Voices belong to a model: timbre-v3.0 voices are not valid for v2.5.
// Errors: 401 bad key, 402 no credit, 429 RATE_LIMITED (an account may allow one active request).
import type { LanguageCode, STTResponse } from "../types";
import { VIGYA } from "../persona";
import { DEFAULT_VOICE_ID, voiceById } from "../teachers";
import { sttVerdict } from "../stt-language";

/** GNANI_BASE_URL only exists so scripts/voice-bench/mock-gnani.mjs can stand in for the vendor in latency tests. */
export const GNANI_BASE = process.env.GNANI_BASE_URL?.trim() || "https://api.vachana.ai";
export const STT_MODEL = "prisma-v3.0";

export class GnaniError extends Error {
  constructor(
    message: string,
    /** HTTP status to send to our client: 503 = not available (the client falls back to the browser), 429 = busy. */
    public status = 502,
  ) {
    super(message);
  }
}

/**
 * Our language codes are Gnani's own, but for prisma-v3.0 they are only HINTS ("the transcript follows the language
 * actually spoken", docs.gnani.ai). Hindi students mix English in, so Hindi hints both. With the picker on English,
 * a hint of en-IN alone made Bengali/Tamil/Hindi speech come back as romanised Latin text (so the app never
 * noticed the language): English therefore listens for Indian languages too (`indic-auto`: all 10 languages).
 */
export function gnaniSttLanguage(language: LanguageCode): string {
  if (language === "en-IN") return "indic-auto";
  return language === "hi-IN" ? "hi-IN,en-IN" : language;
}
export const gnaniTtsLanguage = (language: LanguageCode): string => language;
export const gnaniSttFormat = (language: LanguageCode): "codemix" | "transcribe" => (language === "hi-IN" ? "codemix" : "transcribe");

/** The Gnani voice for a teacher's voice id (lib/teachers.ts VOICES). GNANI_TTS_* env overrides apply only to Vigya's voice. */
export function gnaniVoice(voiceId?: string): { model: string; voice: string; speed: number } {
  if (voiceId && voiceId !== DEFAULT_VOICE_ID) return { ...voiceById(voiceId).gnani };
  const g = VIGYA.voice.gnani;
  const speedEnv = Number(process.env.GNANI_TTS_SPEED?.trim());
  const speed = Number.isFinite(speedEnv) && speedEnv > 0 ? speedEnv : g.speed;
  return { model: g.model, voice: process.env.GNANI_TTS_VOICE?.trim() || g.voice, speed: Math.min(1.15, Math.max(0.85, speed)) };
}

export function ttsBody(text: string, language: LanguageCode, voiceId?: string) {
  const { model, voice, speed } = gnaniVoice(voiceId);
  return {
    text,
    voice,
    model,
    language: gnaniTtsLanguage(language),
    speed,
    audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "mp3" },
  };
}

function key(): string {
  const k = process.env.GNANI_API_KEY?.trim();
  if (!k) throw new GnaniError("not_configured", 503);
  return k;
}

/** 401/402/403 mean our account is unusable (503: the client falls back to the browser); 429 stays 429. */
export function gnaniStatus(upstream: number): number {
  if (upstream === 429) return 429;
  if (upstream === 401 || upstream === 402 || upstream === 403) return 503;
  return 502;
}

async function fail(what: string, res: Response): Promise<never> {
  const detail = await res.text().catch(() => "");
  throw new GnaniError(`gnani ${what} failed: ${res.status} ${detail.slice(0, 200)}`, gnaniStatus(res.status));
}

// This account allows a single active request (3 parallel TTS calls -> 1 OK, 2 x 429). Calls go one at a
// time per process; serverless instances can still overlap, so a 429 is retried with a jittered back-off
// (the other request normally finishes in 1-3 s).
const RETRY_DELAYS_MS = [500, 900, 1300, 1800, 2400];
let gate: Promise<unknown> = Promise.resolve();
/** Wait for our turn; the returned function hands the turn to the next caller (call it exactly once). */
async function acquire(): Promise<() => void> {
  const prev = gate;
  let release!: () => void;
  gate = new Promise<void>((r) => (release = r));
  await prev.catch(() => undefined);
  return release;
}
async function serial<T>(fn: () => Promise<T>): Promise<T> {
  const release = await acquire();
  try {
    return await fn();
  } finally {
    release();
  }
}

async function call(what: string, url: string, init: () => RequestInit, signal?: AbortSignal): Promise<Response> {
  return serial(async () => {
    for (let attempt = 0; ; attempt++) {
      const timeout = AbortSignal.timeout(25_000);
      const res = await fetch(url, { ...init(), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
      if (res.ok) return res;
      if (res.status === 429 && attempt < RETRY_DELAYS_MS.length) {
        await res.arrayBuffer().catch(() => undefined);
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]! + Math.random() * 300));
        continue;
      }
      return fail(what, res);
    }
  });
}

export async function gnaniSpeak(text: string, language: LanguageCode, signal?: AbortSignal, voiceId?: string): Promise<{ audio: Uint8Array; contentType: string }> {
  const k = key();
  const res = await call(
    "tts",
    `${GNANI_BASE}/api/v1/tts/inference`,
    () => ({ method: "POST", headers: { "X-API-Key-ID": k, "Content-Type": "application/json", Accept: "audio/mpeg" }, body: JSON.stringify(ttsBody(text, language, voiceId)) }),
    signal,
  );
  const audio = new Uint8Array(await res.arrayBuffer());
  if (!audio.length) throw new GnaniError("gnani tts returned no audio", 502);
  return { audio, contentType: res.headers.get("content-type")?.split(";")[0] || "audio/mpeg" };
}

/* ---- Streaming TTS (SSE) ----------------------------------------------------------------------
 * POST /api/v1/tts/sse returns base64 audio chunks as they are generated: the first audio arrives in ~0.5 s
 * where the REST call returns the whole sentence after 1-3.5 s (scripts/voice-bench, Nov 2026). Billing is per
 * character either way. The one-active-request limit still applies (a second concurrent SSE/REST call got 429),
 * so the gate below stays held until the stream has been fully read. GNANI_TTS_MODE=rest turns this off.
 */
export const gnaniTtsMode = (): "sse" | "rest" => (process.env.GNANI_TTS_MODE?.trim().toLowerCase() === "rest" ? "rest" : "sse");

/** Incremental parser of Gnani's SSE audio stream: push() text, get decoded audio chunks; throws on an `error` event. */
export function createSseAudioParser() {
  let buf = "";
  let complete = false;
  return {
    get complete() {
      return complete;
    },
    push(text: string): Uint8Array[] {
      buf += text.replace(/\r\n/g, "\n");
      const out: Uint8Array[] = [];
      for (let i = buf.indexOf("\n\n"); i >= 0; i = buf.indexOf("\n\n")) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        let event = "message";
        let data = "";
        for (const line of block.split("\n")) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          else if (line.startsWith("data:")) data += line.slice(5).trim();
        }
        if (!data) continue;
        let j: { audio?: string; is_final?: boolean; message?: string };
        try {
          j = JSON.parse(data);
        } catch {
          continue;
        }
        if (event === "error") throw new GnaniError(`gnani tts stream error: ${String(j.message ?? "").slice(0, 120)}`, 502);
        if (j.audio) out.push(new Uint8Array(Buffer.from(j.audio, "base64")));
        if (event === "complete" || j.is_final) complete = true;
      }
      return out;
    },
  };
}

/**
 * Start a streaming synthesis. Resolves once the FIRST audio bytes exist (so the caller can still fall back to REST
 * before sending headers) with a stream of the MP3 bytes. The one-request gate is released when the stream ends,
 * errors or is cancelled.
 */
export async function gnaniSpeakStream(text: string, language: LanguageCode, signal?: AbortSignal, voiceId?: string): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string }> {
  const k = key();
  const release = await acquire();
  let released = false;
  const done = () => {
    if (!released) {
      released = true;
      release();
    }
  };
  const ctl = new AbortController();
  const abort = () => ctl.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 25_000);
  const cleanup = () => {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
    done();
  };
  try {
    let res: Response | null = null;
    for (let attempt = 0; ; attempt++) {
      res = await fetch(`${GNANI_BASE}/api/v1/tts/sse`, { method: "POST", headers: { "X-API-Key-ID": k, "Content-Type": "application/json" }, body: JSON.stringify(ttsBody(text, language, voiceId)), signal: ctl.signal });
      if (res.ok) break;
      if (res.status === 429 && attempt < RETRY_DELAYS_MS.length) {
        await res.arrayBuffer().catch(() => undefined);
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]! + Math.random() * 300));
        continue;
      }
      return await fail("tts-sse", res);
    }
    if (!res.body) throw new GnaniError("gnani tts stream has no body", 502);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    const parser = createSseAudioParser();
    let queue: Uint8Array[] = [];
    // Read until the first audio chunk (or the end).
    while (!queue.length) {
      const { done: end, value } = await reader.read();
      if (end) break;
      queue = parser.push(dec.decode(value, { stream: true }));
    }
    if (!queue.length) throw new GnaniError("gnani tts stream returned no audio", 502);
    const stream = new ReadableStream<Uint8Array>({
      async pull(c) {
        try {
          while (!queue.length) {
            if (parser.complete) {
              cleanup();
              return c.close();
            }
            const { done: end, value } = await reader.read();
            if (end) {
              cleanup();
              return c.close();
            }
            queue = parser.push(dec.decode(value, { stream: true }));
          }
          c.enqueue(queue.shift()!);
        } catch (e) {
          cleanup();
          c.error(e);
        }
      },
      cancel() {
        ctl.abort();
        cleanup();
      },
    });
    return { stream, contentType: "audio/mpeg" };
  } catch (e) {
    cleanup();
    throw e;
  }
}

/**
 * Gnani transcript. The picker's language is only a hint to Gnani, which follows the language actually spoken. The
 * verdict (lib/stt-language.ts) then fixes the rest: Urdu script is transcribed again as Hindi. `supported` is false
 * when Gnani heard a language the app does not speak (gu-IN, pa-IN...); the caller decides the fallback.
 */
export async function gnaniTranscribe(audio: Blob, language: LanguageCode, filename = "speech.wav", signal?: AbortSignal): Promise<STTResponse & { supported: boolean }> {
  const first = await gnaniOnce(audio, gnaniSttLanguage(language), gnaniSttFormat(language), filename, signal);
  // No detected code: the hint stands in for it.
  const v = sttVerdict(first.detected ?? language, first.text);
  if (!first.text || !v.retry) return { text: first.text, language: v.language, supported: true };
  if (v.retry === "en-IN") return { text: first.text, language: first.detected ?? undefined, supported: false };
  console.info(`[stt] gnani heard ${first.detected ?? "?"}; again as ${v.retry}`);
  const again = await gnaniOnce(audio, gnaniSttLanguage(v.retry), gnaniSttFormat(v.retry), filename, signal);
  return { text: again.text, language: v.retry, supported: true };
}

/** Gnani with an English hint: the fallback for a language the app does not speak when Whisper is not configured. */
export async function gnaniEnglish(audio: Blob, filename = "speech.wav", signal?: AbortSignal): Promise<STTResponse> {
  const r = await gnaniOnce(audio, "en-IN", "transcribe", filename, signal);
  return { text: r.text, language: "en-IN" };
}

async function gnaniOnce(audio: Blob, code: string, format: string, filename: string, signal?: AbortSignal): Promise<{ text: string; detected?: string | null }> {
  const k = key();
  const res = await call(
    "stt",
    `${GNANI_BASE}/stt/v3`,
    () => {
      const form = new FormData();
      form.append("audio_file", audio, filename);
      form.append("language_code", code);
      form.append("model", STT_MODEL);
      form.append("format", format);
      return { method: "POST", headers: { "X-API-Key-ID": k }, body: form };
    },
    signal,
  );
  const json = (await res.json()) as { transcript?: string; detected_language_code?: string | null };
  return { text: (json.transcript ?? "").trim(), detected: json.detected_language_code };
}
