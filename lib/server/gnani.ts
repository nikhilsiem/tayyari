// Gnani (Vachana) speech, used in free mode (AI_PROVIDER=free, see provider.ts). Verified against docs.gnani.ai:
//   base https://api.vachana.ai, header `X-API-Key-ID`.
//   STT: POST /stt/v3 multipart {audio_file, language_code, model:"prisma-v3.0", format} -> {transcript, detected_language_code}.
//        wav/mp3/ogg/flac/aac/m4a, at most 30 s (WebM is not listed).
//   TTS: POST /api/v1/tts/inference JSON {text, voice, model, language, speed, audio_config} -> binary audio.
//        Container mp3 -> audio/mpeg. Voices belong to a model: timbre-v3.0 voices are not valid for v2.5.
// Errors: 401 bad key, 402 no credit, 429 RATE_LIMITED (an account may allow one active request).
import type { LanguageCode, STTResponse } from "../types";
import { VIGYA } from "../persona";

export const GNANI_BASE = "https://api.vachana.ai";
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

/** Our language codes are Gnani's own. Hindi students mix English in, so STT hints both. */
export function gnaniSttLanguage(language: LanguageCode): string {
  return language === "hi-IN" ? "hi-IN,en-IN" : language;
}
export const gnaniTtsLanguage = (language: LanguageCode): string => language;
export const gnaniSttFormat = (language: LanguageCode): "codemix" | "transcribe" => (language === "hi-IN" ? "codemix" : "transcribe");

export function gnaniVoice(): { model: string; voice: string; speed: number } {
  const g = VIGYA.voice.gnani;
  const speedEnv = Number(process.env.GNANI_TTS_SPEED?.trim());
  const speed = Number.isFinite(speedEnv) && speedEnv > 0 ? speedEnv : g.speed;
  return { model: g.model, voice: process.env.GNANI_TTS_VOICE?.trim() || g.voice, speed: Math.min(1.15, Math.max(0.85, speed)) };
}

export function ttsBody(text: string, language: LanguageCode) {
  const { model, voice, speed } = gnaniVoice();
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
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = gate.then(fn, fn);
  gate = run.catch(() => undefined);
  return run;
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

export async function gnaniSpeak(text: string, language: LanguageCode, signal?: AbortSignal): Promise<{ audio: Uint8Array; contentType: string }> {
  const k = key();
  const res = await call(
    "tts",
    `${GNANI_BASE}/api/v1/tts/inference`,
    () => ({ method: "POST", headers: { "X-API-Key-ID": k, "Content-Type": "application/json", Accept: "audio/mpeg" }, body: JSON.stringify(ttsBody(text, language)) }),
    signal,
  );
  const audio = new Uint8Array(await res.arrayBuffer());
  if (!audio.length) throw new GnaniError("gnani tts returned no audio", 502);
  return { audio, contentType: res.headers.get("content-type")?.split(";")[0] || "audio/mpeg" };
}

export async function gnaniTranscribe(audio: Blob, language: LanguageCode, filename = "speech.wav", signal?: AbortSignal): Promise<STTResponse> {
  const k = key();
  const res = await call(
    "stt",
    `${GNANI_BASE}/stt/v3`,
    () => {
      const form = new FormData();
      form.append("audio_file", audio, filename);
      form.append("language_code", gnaniSttLanguage(language));
      form.append("model", STT_MODEL);
      form.append("format", gnaniSttFormat(language));
      return { method: "POST", headers: { "X-API-Key-ID": k }, body: form };
    },
    signal,
  );
  const json = (await res.json()) as { transcript?: string; detected_language_code?: string | null };
  return { text: (json.transcript ?? "").trim(), language: json.detected_language_code ?? undefined };
}
