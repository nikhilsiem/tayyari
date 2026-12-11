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
const WHISPER: Partial<Record<string, LanguageCode | "urdu">> = {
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
 * Gujarati written in Devanagari: Whisper and Gnani both label some Gujarati speech as Hindi and write it in Hindi letters.
 * These words are common in Gujarati and not Hindi words; two or more in one transcript mean Gujarati.
 */
const GUJARATI = new Set("छे छो तमे अमे पछी नथी शुं केम आपणे हतुं एटले जोईए सारुं मारुं तमारुं थयुं गयुं वधारे माटे".split(" "));
export function looksGujarati(text: string): boolean {
  let hits = 0;
  for (const w of text.split(/[\s,.!?।|"'()]+/)) if (GUJARATI.has(w)) hits++;
  return hits >= 2;
}

/** Share of the letters that are Arabic script (0 when there are no letters). */
function arabicShare(text: string): number {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const arabic = text.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g)?.length ?? 0;
  return letters ? arabic / letters : 0;
}

/** The script each language is written in (Latin is allowed alongside: English words and formulae are mixed in). */
const SCRIPT: Record<LanguageCode, RegExp | null> = {
  "en-IN": null,
  "hi-IN": /[\u0900-\u097F]/gu,
  "mr-IN": /[\u0900-\u097F]/gu,
  "bn-IN": /[\u0980-\u09FF]/gu,
  "ta-IN": /[\u0B80-\u0BFF]/gu,
  "te-IN": /[\u0C00-\u0C7F]/gu,
  "kn-IN": /[\u0C80-\u0CFF]/gu,
};

/**
 * Is the text written in the script of `language`? Letters in any other script than Latin and the language's own may
 * be at most a tenth of the letters, or, for an Indian language, a third of its own letters (a stray letter in a long
 * Tamil sentence). Gurmukhi or Gujarati script marked English, or Gurmukhi marked Hindi, is not.
 */
export function scriptFits(text: string, language: LanguageCode): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return true;
  const latin = text.match(/[A-Za-z\u00C0-\u024F]/g)?.length ?? 0;
  const own = SCRIPT[language] ? (text.match(SCRIPT[language]!)?.filter((c) => /\p{L}/u.test(c)).length ?? 0) : 0;
  const other = letters - latin - own;
  return other <= letters * 0.1 || other * 3 <= own;
}

/**
 * English function words that are not also common romanised Hindi, Punjabi or Gujarati words (so not "to", "me", "do",
 * "is", "the", "he", "so", "in", "a", "i").
 */
const ENGLISH = new Set("are was were be been being of on at for and or but with that this it its as by from you your we our they their his her my not have has had will would can could what which who how why when where there if than also into about an".split(" "));

/**
 * Does Latin text read as English, not as romanised Gujarati or Punjabi? At least a tenth of its words are English
 * function words. Under four words is too short to judge, and counts as English.
 */
export function looksEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  if (words.length < 4) return true;
  return words.filter((w) => ENGLISH.has(w)).length >= words.length * 0.1;
}

/**
 * Verdict on a transcript the recogniser made with the language left open. `detected` is its detected language
 * (Whisper name/code or a Gnani code like "gu-IN"), absent when it gave none.
 */
export function sttVerdict(detected: string | null | undefined, text: string): SttVerdict {
  const d = (detected ?? "").trim().toLowerCase();
  // A Gnani code like "hi-IN" is ours when it is one of LANGUAGES; "ur-IN" is Urdu; any other Gnani code is not ours.
  const gnani = isLang(detected?.trim()) ? (detected!.trim() as LanguageCode) : null;
  const lang = !d ? null : gnani ?? WHISPER[d] ?? (d.startsWith("ur-") ? "urdu" : "foreign");
  // Arabic script is Hindi heard as Urdu: when the label is Hindi, Urdu or missing, or most of the letters are Arabic.
  // One stray Arabic letter in English or Tamil text is not.
  if (hasArabicScript(text) && (lang === null || lang === "hi-IN" || lang === "urdu" || arabicShare(text) >= 0.5)) return { language: "hi-IN", retry: "hi-IN" };
  if (lang === "urdu") return { language: "hi-IN", retry: "hi-IN" };
  if (lang === "hi-IN" && looksGujarati(text)) return { language: "en-IN", retry: "en-IN" };
  if (lang === "foreign") return { language: "en-IN", retry: "en-IN" };
  // A label the text does not match (Gurmukhi called Hindi, Gujarati script called English, or a missing label taken
  // from an English hint) is a language the app does not speak: English.
  const language = lang ?? "en-IN";
  return scriptFits(text, language) ? { language, retry: null } : { language: "en-IN", retry: "en-IN" };
}
