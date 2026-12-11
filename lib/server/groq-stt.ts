// Optional faster STT for free mode: Groq's Whisper (OpenAI-compatible /audio/transcriptions, same key as the chat
// model: REASONING_API_KEY). STT_PROVIDER=gnani (default) | groq | auto.
//   gnani: Gnani prisma-v3.0 for every language (most accurate on Tamil/Telugu in scripts/voice-bench).
//   groq:  Whisper for every language.
//   auto:  Whisper for Hindi/Hinglish and English, Gnani for the rest.
// Whisper answered in 0.3-0.9 s where Gnani needed 1.1-1.8 s, and it keeps Gnani's single request slot free for TTS.
// Any Whisper error falls back to Gnani (see app/api/stt/route.ts). Needs REASONING_API_BASE to be Groq.
import type { LanguageCode, STTResponse } from "../types";
import { GnaniError } from "./gnani";
import { hasArabicScript, sttVerdict, type SttVerdict } from "../stt-language";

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
 * speech into Hindi-letter nonsense. One call. The verdict (lib/stt-language.ts) says whether the text is usable:
 * `retry` hi-IN means Hindi came back in Urdu script (Whisper keeps the Urdu script even with Hindi forced, so the caller
 * asks Gnani), en-IN means a language the app does not speak. See lib/server/stt-free.ts.
 */
export async function groqDetect(audio: Blob, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<{ text: string; detected?: string } & SttVerdict> {
  const first = await groqOnce(audio, null, filename, signal, timeoutMs);
  return { ...first, ...sttVerdict(first.detected, first.text) };
}

/** Whisper for long teacher recordings: detected language, and Hindi forced once when it wrote Urdu script. */
export async function groqTranscribe(audio: Blob, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse> {
  const d = await groqDetect(audio, filename, signal, timeoutMs);
  if (d.retry !== "hi-IN" || !d.text) return { text: d.text, language: d.language };
  const again = await groqOnce(audio, "hi", filename, signal, timeoutMs);
  return { text: hasArabicScript(again.text) ? d.text : again.text, language: "hi-IN" };
}

/** Whisper with one language forced: English is the fallback for a language the app does not speak; Hindi is a last try. */
export async function groqForced(audio: Blob, language: "en-IN" | "hi-IN", filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse> {
  const r = await groqOnce(audio, language.slice(0, 2), filename, signal, timeoutMs);
  return { text: r.text, language };
}

/** Whisper's translation to English, from any language it hears: the English fallback (whisper-large-v3 only). */
export async function groqTranslate(audio: Blob, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse> {
  const r = await groqOnce(audio, "translate", filename, signal, timeoutMs);
  return { text: r.text, language: "en-IN" };
}

async function groqOnce(audio: Blob, lang: string | null, filename: string, signal: AbortSignal | undefined, timeoutMs: number): Promise<{ text: string; detected?: string }> {
  const b = base();
  const k = key();
  if (!b || !k) throw new GnaniError("groq_stt_not_configured", 503);
  const translate = lang === "translate";
  if (translate) lang = "en";
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", translate ? "whisper-large-v3" : groqSttModel());
  if (lang && !translate) form.append("language", lang);
  // verbose_json carries the detected language when none was forced.
  form.append("response_format", lang ? "json" : "verbose_json");
  form.append("temperature", "0");
  const timeout = AbortSignal.timeout(timeoutMs);
  const res = await fetch(`${b}/audio/${translate ? "translations" : "transcriptions"}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${k}` },
    body: form,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new GnaniError(`groq stt failed: ${res.status} ${detail.slice(0, 160)}`, res.status === 429 ? 429 : 502);
  }
  const json = (await res.json()) as { text?: string; language?: string; segments?: { no_speech_prob?: number; avg_logprob?: number }[] };
  return { text: noSpeech(json.segments) ? "" : cleanWhisperText(json.text ?? ""), detected: json.language };
}

/** Whisper's own silence rule, on every segment: likely no speech and a low-confidence text (noise, not words). */
export function noSpeech(segments?: { no_speech_prob?: number; avg_logprob?: number }[]): boolean {
  return !!segments?.length && segments.every((g) => (g.no_speech_prob ?? 0) > 0.6 && (g.avg_logprob ?? 0) < -1);
}
