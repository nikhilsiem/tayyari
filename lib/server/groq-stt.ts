// Optional faster STT for free mode: Groq's Whisper (OpenAI-compatible /audio/transcriptions, same key as the chat
// model: REASONING_API_KEY). STT_PROVIDER=gnani (default) | groq | auto.
//   gnani: Gnani prisma-v3.0 for every language (most accurate on Tamil/Telugu in scripts/voice-bench).
//   groq:  Whisper for every language.
//   auto:  Whisper for Hindi/Hinglish and English, Gnani for the rest.
// Whisper answered in 0.3-0.9 s where Gnani needed 1.1-1.8 s, and it keeps Gnani's single request slot free for TTS.
// Any Whisper error falls back to Gnani (see app/api/stt/route.ts). Needs REASONING_API_BASE to be Groq.
import type { LanguageCode, STTResponse } from "../types";
import { GnaniError } from "./gnani";
import { sttVerdict } from "../stt-language";

export type SttProvider = "gnani" | "groq" | "auto";

export function sttProvider(): SttProvider {
  const v = process.env.STT_PROVIDER?.trim().toLowerCase();
  return v === "groq" || v === "auto" ? v : "gnani";
}

const base = (): string | null => {
  const b = (process.env.GROQ_STT_BASE ?? process.env.REASONING_API_BASE ?? "").trim().replace(/\/$/, "");
  return /groq\.com/i.test(b) ? b : null;
};
const key = (): string | undefined => process.env.GROQ_STT_KEY?.trim() || process.env.REASONING_API_KEY?.trim() || undefined;
export const groqSttModel = (): string => process.env.GROQ_STT_MODEL?.trim() || "whisper-large-v3";

/** Should this language go to Groq Whisper first? (Pure: depends on env only.) */
export function useGroqStt(language: LanguageCode): boolean {
  if (!base() || !key()) return false;
  const p = sttProvider();
  return p === "groq" || (p === "auto" && (language === "hi-IN" || language === "en-IN"));
}

/** Whisper invents these on near-silence; treat them as "no speech". */
const HALLUCINATIONS = /^\s*(thank you\.?|thanks for watching\.?|thanks for watching!?|you\.?|bye\.?|\.+|subtitles? by .*|धन्यवाद\.?|शुक्रिया\.?)\s*$/i;
export const cleanWhisperText = (t: string): string => (HALLUCINATIONS.test(t) ? "" : t.trim());

/**
 * Whisper with the language left open, whatever the picker says: forcing the picker's language turned Tamil or English
 * speech into Hindi-letter nonsense. The verdict (lib/stt-language.ts) then fixes what Whisper gets wrong: Hindi
 * written in Urdu script is transcribed again as Hindi. `supported` is false when Whisper heard a language the app does
 * not speak; the caller decides the fallback (see lib/server/stt-free.ts). The picker is unused here on purpose.
 */
export async function groqTranscribe(audio: Blob, _picker: LanguageCode, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse & { supported: boolean }> {
  const first = await groqOnce(audio, null, filename, signal, timeoutMs);
  const v = sttVerdict(first.detected, first.text);
  if (!first.text || !v.retry) return { text: first.text, language: v.language, supported: true };
  if (v.retry === "en-IN") return { text: first.text, language: first.detected, supported: false };
  console.info(`[stt] whisper heard ${first.detected ?? "?"}; again as ${v.retry}`);
  const again = await groqOnce(audio, v.retry.slice(0, 2), filename, signal, timeoutMs);
  return { text: again.text, language: v.retry, supported: true };
}

/** Whisper with English forced: the fallback for a language the app does not speak. */
export async function groqEnglish(audio: Blob, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse> {
  const r = await groqOnce(audio, "en", filename, signal, timeoutMs);
  return { text: r.text, language: "en-IN" };
}

async function groqOnce(audio: Blob, lang: string | null, filename: string, signal: AbortSignal | undefined, timeoutMs: number): Promise<{ text: string; detected?: string }> {
  const b = base();
  const k = key();
  if (!b || !k) throw new GnaniError("groq_stt_not_configured", 503);
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", groqSttModel());
  if (lang) form.append("language", lang);
  // verbose_json carries the detected language when none was forced.
  form.append("response_format", lang ? "json" : "verbose_json");
  form.append("temperature", "0");
  const timeout = AbortSignal.timeout(timeoutMs);
  const res = await fetch(`${b}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${k}` },
    body: form,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new GnaniError(`groq stt failed: ${res.status} ${detail.slice(0, 160)}`, res.status === 429 ? 429 : 502);
  }
  const json = (await res.json()) as { text?: string; language?: string };
  return { text: cleanWhisperText(json.text ?? ""), detected: json.language };
}
