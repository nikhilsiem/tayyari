// Streaming (verified against sarvamai@1.1.15 and probes, Nov 2026; used by services/voice-relay, not by this file):
//   STT: wss://api.sarvam.ai/speech-to-text-realtime/ws, model saaras:v3-realtime (or saaras:v4), header
//        Api-Subscription-Key (query param rejected; also accepted as subprotocol `api-subscription-key.<KEY>`),
//        linear16 16 kHz base64 JSON audio_input, server VAD (silence_duration_ms), 60 s inactivity timeout,
//        silence is billed. No ephemeral tokens exist, hence the relay.
//   TTS WebSocket (/text-to-speech/ws): first audio ~480 ms after text vs ~500 ms for the HTTP stream above,
//        so it is NOT used (no measurable gain; min_buffer_size must be >= 30).
// Sarvam speech APIs. Request/response shapes verified against the official `sarvamai@1.1.14`
// SDK (generated from Sarvam's OpenAPI spec): auth header `api-subscription-key`, base
// https://api.sarvam.ai.
//   TTS: POST /text-to-speech  JSON {text, language_code, model, speaker, pace, speech_sample_rate,
//        output_audio_codec} -> {request_id, audios: [base64]}. bulbul:v3 allows <= 2500 chars.
//   STT: POST /speech-to-text  multipart {file, model, mode, language_code} -> {transcript, language_code}.
//        REST is for clips under 30 s.
//   TTS stream: POST /text-to-speech/stream JSON {text, target_language_code, model, speaker, pace,
//        output_audio_codec:"mp3"} -> audio/mpeg chunks (first bytes ~0.5 s on bulbul:v3). Used by
//        /api/tts/stream for voice mode, one sentence per request.
import type { LanguageCode, STTResponse } from "../types";
import { VIGYA } from "../persona";
import { DEFAULT_VOICE_ID, voiceById } from "../teachers";
import { SARVAM_BASE } from "./llm";
import { isFreeMode } from "./provider";

export const TTS_MODEL = "bulbul:v3";
export const TTS_MAX_CHARS = 2500;
export const STT_MODEL = "saaras:v3";

function key(): string {
  const k = process.env.SARVAM_API_KEY?.trim();
  if (!k) throw new SarvamError("not_configured", 503);
  return k;
}

export class SarvamError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

/** Split text into chunks of at most `max` chars, preferring sentence, then word, boundaries. */
export function chunkText(text: string, max = TTS_MAX_CHARS): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const sentences = clean.match(/[^.!?।॥]+[.!?।॥]*\s*/g) ?? [clean];
  const chunks: string[] = [];
  let cur = "";
  const pushPiece = (piece: string) => {
    if ((cur + piece).length <= max) {
      cur += piece;
      return;
    }
    if (cur.trim()) chunks.push(cur.trim());
    cur = "";
    if (piece.length <= max) {
      cur = piece;
      return;
    }
    // A single over-long sentence: split on words, hard-split giant words.
    for (const word of piece.split(/(?<=\s)/)) {
      if ((cur + word).length > max && cur.trim()) {
        chunks.push(cur.trim());
        cur = "";
      }
      let w = word;
      while (w.length > max) {
        chunks.push(w.slice(0, max));
        w = w.slice(max);
      }
      cur += w;
    }
  };
  for (const s of sentences) pushPiece(s);
  if (cur.trim()) chunks.push(cur.trim());
  return chunks;
}

export interface TtsVoice {
  model: string;
  speaker: string;
  pace: number;
}

function envStr(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

export const isV4Model = (model: string) => /^bulbul:v4/.test(model);

/**
 * The Sarvam voice for a language: persona defaults (bulbul:v3 + simran, pace 1.15) with env
 * overrides. For bulbul:v4* models the speaker must be a v4 persona id, picked per language from
 * VIGYA.voice.v4Speakers; Tamil (no female v4 voice) falls back to bulbul:v3 + simran.
 * An explicit SARVAM_TTS_SPEAKER wins for every language.
 */
export function ttsVoice(language: LanguageCode, voiceId?: string): TtsVoice {
  const v = VIGYA.voice;
  // A created teacher's voice: the catalogue's bulbul:v3 speaker (env overrides are Vigya's).
  if (voiceId && voiceId !== DEFAULT_VOICE_ID) return { model: "bulbul:v3", speaker: voiceById(voiceId).sarvam, pace: 1.1 };
  const paceEnv = Number(envStr("SARVAM_TTS_PACE"));
  const pace = Number.isFinite(paceEnv) && paceEnv > 0 ? Math.min(2, Math.max(0.5, paceEnv)) : v.pace;
  const model = envStr("SARVAM_TTS_MODEL") ?? v.model;
  const speakerEnv = envStr("SARVAM_TTS_SPEAKER");
  if (speakerEnv) return { model, speaker: speakerEnv, pace };
  if (isV4Model(model)) {
    const persona = v.v4Speakers[language];
    if (persona) return { model, speaker: persona, pace };
    return { model: v.v4Fallback.model, speaker: v.v4Fallback.speaker, pace };
  }
  return { model, speaker: v.speaker, pace };
}

export function ttsRequestBody(text: string, language: LanguageCode, voiceId?: string) {
  const { model, speaker, pace } = ttsVoice(language, voiceId);
  return {
    text,
    language_code: language,
    model,
    speaker,
    pace,
    speech_sample_rate: 24000,
    output_audio_codec: "mp3",
  };
}

/** Body for POST /text-to-speech/stream (note: target_language_code). */
export function ttsStreamRequestBody(text: string, language: LanguageCode, voiceId?: string) {
  const { model, speaker, pace } = ttsVoice(language, voiceId);
  return { text, target_language_code: language, model, speaker, pace, output_audio_codec: "mp3" };
}

/**
 * Open Sarvam's streaming TTS and return the upstream audio/mpeg body unbuffered. Throws
 * SarvamError (503 when not configured) before any bytes if the upstream request fails.
 */
export async function ttsStream(text: string, language: LanguageCode, signal?: AbortSignal, voiceId?: string): Promise<ReadableStream<Uint8Array>> {
  const res = await fetch(`${SARVAM_BASE}/text-to-speech/stream`, {
    method: "POST",
    headers: { "api-subscription-key": key(), "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify(ttsStreamRequestBody(text, language, voiceId)),
    signal,
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new SarvamError(`tts_stream_failed: ${res.status} ${detail.slice(0, 200)}`, res.status === 429 ? 429 : 502);
  }
  return res.body;
}

/** Strip a leading ID3v2 tag so concatenated MP3 chunks don't carry tags mid-stream. */
export function stripId3(buf: Uint8Array): Uint8Array {
  if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size = ((buf[6]! & 0x7f) << 21) | ((buf[7]! & 0x7f) << 14) | ((buf[8]! & 0x7f) << 7) | (buf[9]! & 0x7f);
    const footer = buf[5]! & 0x10 ? 10 : 0;
    return buf.subarray(10 + size + footer);
  }
  return buf;
}

async function ttsOne(text: string, language: LanguageCode, signal?: AbortSignal, voiceId?: string): Promise<Uint8Array> {
  const res = await fetch(`${SARVAM_BASE}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": key(), "Content-Type": "application/json" },
    body: JSON.stringify(ttsRequestBody(text, language, voiceId)),
    signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new SarvamError(`tts_failed: ${res.status} ${detail.slice(0, 200)}`, res.status === 429 ? 429 : 502);
  }
  const json = (await res.json()) as { audios?: string[] };
  const parts = (json.audios ?? []).map((b64) => new Uint8Array(Buffer.from(b64, "base64")));
  if (!parts.length) throw new SarvamError("tts_empty", 502);
  return concatBytes(parts);
}

export function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/**
 * Synthesize speech as one MP3. Long text is chunked to the per-request limit, chunks are
 * synthesized (up to 3 in parallel) and the MP3 byte streams concatenated in order. MP3 is a
 * sequence of self-contained frames, so concatenation plays back correctly in browsers.
 */
export async function synthesize(text: string, language: LanguageCode, signal?: AbortSignal, voiceId?: string): Promise<Uint8Array> {
  const chunks = chunkText(text, TTS_MAX_CHARS);
  if (!chunks.length) throw new SarvamError("empty_text", 400);
  const results: Uint8Array[] = new Array(chunks.length);
  let next = 0;
  const worker = async () => {
    while (next < chunks.length) {
      const i = next++;
      results[i] = await ttsOne(chunks[i]!, language, signal, voiceId);
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, chunks.length) }, worker));
  return concatBytes(results.map((r, i) => (i === 0 ? r : stripId3(r))));
}

export function sttMode(language: LanguageCode): "codemix" | "transcribe" {
  // Hindi students mix English terms freely; codemix keeps English words in Latin script.
  return language === "hi-IN" ? "codemix" : "transcribe";
}

export function sttForm(audio: Blob, filename: string, language: LanguageCode): FormData {
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", process.env.SARVAM_STT_MODEL?.trim() || STT_MODEL);
  form.append("mode", sttMode(language));
  form.append("language_code", language);
  return form;
}

export async function transcribe(audio: Blob, filename: string, language: LanguageCode, signal?: AbortSignal): Promise<STTResponse> {
  const res = await fetch(`${SARVAM_BASE}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": key() },
    body: sttForm(audio, filename, language),
    signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new SarvamError(`stt_failed: ${res.status} ${detail.slice(0, 200)}`, res.status === 429 ? 429 : 502);
  }
  const json = (await res.json()) as { transcript?: string; language_code?: string | null };
  return { text: (json.transcript ?? "").trim(), language: json.language_code ?? undefined };
}

let lastWarm = 0;

/**
 * Open `count` keep-alive connections to api.sarvam.ai ahead of use. A cold TLS connection costs
 * ~0.9 s from the sandbox (and Node drops idle sockets after ~4 s), which otherwise lands on the
 * first TTS request of every voice reply. Fire-and-forget; throttled to once per second per process.
 * `GET /` is free (404) and touches no credits.
 */
export function preconnectSarvam(count = 2): void {
  if (!process.env.SARVAM_API_KEY?.trim() || isFreeMode()) return;
  const now = Date.now();
  if (now - lastWarm < 1000) return;
  lastWarm = now;
  for (let i = 0; i < count; i++) {
    void fetch(`${SARVAM_BASE}/`, { method: "GET", signal: AbortSignal.timeout(5000) })
      .then((r) => r.arrayBuffer())
      .catch(() => {});
  }
}

export function resetPreconnect(): void {
  lastWarm = 0;
}
