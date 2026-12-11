// Which language did the speech recogniser hear, and is its transcript usable as is? Pure, shared by the Whisper and
// Gnani paths of /api/stt. Rules:
//   - A language the app speaks (LANGUAGES in lib/types.ts) is kept, and written in its own script.
//   - Hindi heard as Urdu (the spoken languages are the same; Whisper often picks Urdu and writes Arabic script) is
//     Hindi: transcribe again with Hindi forced, so the text comes out in Devanagari.
//   - Any other language the app does not speak: transcribe again with English forced (the fallback language).
import { LANGUAGES, type LanguageCode } from "./types";

const isLang = (c: unknown): c is LanguageCode => LANGUAGES.some((l) => l.code === c);

/** Arabic-script letters (Urdu, Arabic, Persian, Kashmiri, Sindhi): never right for this app's students. */
export const hasArabicScript = (text: string): boolean => /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(text);

/** Whisper's detected language (a name like "hindi" or a code like "hi") as one of ours, "urdu", or null if unknown. */
const WHISPER: Record<string, LanguageCode | "urdu"> = {
  english: "en-IN", en: "en-IN",
  hindi: "hi-IN", hi: "hi-IN",
  // Whisper sometimes labels Hindi speech as these two; both are written in Devanagari, so the text is already right.
  nepali: "hi-IN", ne: "hi-IN", sanskrit: "hi-IN", sa: "hi-IN",
  urdu: "urdu", ur: "urdu",
  tamil: "ta-IN", ta: "ta-IN",
  telugu: "te-IN", te: "te-IN",
  marathi: "mr-IN", mr: "mr-IN",
  bengali: "bn-IN", bn: "bn-IN",
  kannada: "kn-IN", kn: "kn-IN",
};

export interface SttVerdict {
  /** The language of the transcript we return. */
  language: LanguageCode;
  /** Transcribe again with this language forced, or null to keep the text. */
  retry: LanguageCode | null;
}

/**
 * Verdict on a transcript the recogniser made with the language left open. `detected` is its detected language
 * (Whisper name/code or a Gnani code like "gu-IN"), absent when it gave none.
 */
export function sttVerdict(detected: string | null | undefined, text: string): SttVerdict {
  const d = (detected ?? "").trim().toLowerCase();
  if (hasArabicScript(text)) return { language: "hi-IN", retry: "hi-IN" };
  if (!d) return { language: "en-IN", retry: null };
  // A Gnani code like "hi-IN" is ours when it is one of LANGUAGES; "ur-IN" is Urdu; any other Gnani code is not ours.
  const gnani = isLang(detected?.trim()) ? (detected!.trim() as LanguageCode) : null;
  const lang = gnani ?? WHISPER[d] ?? (d.startsWith("ur-") ? "urdu" : null);
  if (lang === "urdu") return { language: "hi-IN", retry: "hi-IN" };
  if (lang) return { language: lang, retry: null };
  return { language: "en-IN", retry: "en-IN" };
}
