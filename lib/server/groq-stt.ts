// Optional faster STT for free mode: Groq's Whisper (OpenAI-compatible /audio/transcriptions, same key as the chat
// model: REASONING_API_KEY). STT_PROVIDER=gnani (default) | groq | auto.
//   gnani: Gnani prisma-v3.0 for every language (most accurate on Tamil/Telugu in scripts/voice-bench).
//   groq:  Whisper for every language.
//   auto:  Whisper for Hindi/Hinglish and English, Gnani for the rest.
// Whisper answered in 0.3-0.9 s where Gnani needed 1.1-1.8 s, and it keeps Gnani's single request slot free for TTS.
// Any Whisper error falls back to Gnani (see app/api/stt/route.ts). Needs REASONING_API_BASE to be Groq.
import type { LanguageCode, STTResponse } from "../types";
import { GnaniError } from "./gnani";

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

export async function groqTranscribe(audio: Blob, language: LanguageCode, filename = "speech.wav", signal?: AbortSignal, timeoutMs = 12_000): Promise<STTResponse> {
  const b = base();
  const k = key();
  if (!b || !k) throw new GnaniError("groq_stt_not_configured", 503);
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", groqSttModel());
  // English picker: let Whisper detect the language (forcing "en" turns Bengali/Hindi speech into English text).
  if (language !== "en-IN") form.append("language", language.slice(0, 2));
  form.append("response_format", "json");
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
  const json = (await res.json()) as { text?: string };
  return { text: cleanWhisperText(json.text ?? ""), language };
}
