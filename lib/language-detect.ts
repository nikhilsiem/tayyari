// Which language did the student actually use? Detected from the Unicode script of the message (and, for voice, the
// speech recogniser's detected_language_code), so a Hindi question asked while the picker says English gets a Hindi reply.
// Isomorphic (server chat route + browser voice/text). The picker language stays the default.
import { LANGUAGES, type LanguageCode } from "./types";

const SCRIPTS: { lang: LanguageCode; re: RegExp }[] = [
  { lang: "hi-IN", re: /[ऀ-ॿ]/gu }, // Devanagari: Hindi, or Marathi (see below)
  { lang: "bn-IN", re: /[ঀ-৿]/gu },
  { lang: "ta-IN", re: /[஀-௿]/gu },
  { lang: "te-IN", re: /[ఀ-౿]/gu },
  { lang: "kn-IN", re: /[ಀ-೿]/gu },
];

const isLang = (c: unknown): c is LanguageCode => LANGUAGES.some((l) => l.code === c);

/** Common Hindi words written in Roman letters (Hinglish). Two or more of these in a short message = Hinglish. */
const HINGLISH = new Set(
  "hai hain hoon hu kya kaise kaisa kaisi kyun kyu kyon kaun kab kahan kitna kitni kitne mujhe mera meri mere main mein me tum aap apna yeh ye woh wo toh to bhi aur ya nahi nahin ka ki ke ko se par pe liye lie batao bataiye bataao samjhao samjhaiye samajh samjha samjhi samajhna hota hoti hote hoga hogi karo karna karte kar sakta sakti sakte chahiye chahta chahti dekho dekhte bolo kuch sab abhi phir fir isse iska iski uska agar lekin matlab sawaal sawal jawab".split(" "),
);

export function looksLikeHinglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length < 2) return false;
  const hits = words.filter((w) => HINGLISH.has(w)).length;
  return hits >= 2 && hits / words.length >= 0.25;
}

/** The Indic language whose script dominates `text`, or null when the text is Latin / has no letters of a supported script. */
export function scriptLanguage(text: string): LanguageCode | null {
  let best: LanguageCode | null = null;
  let bestN = 0;
  let total = 0;
  for (const { lang, re } of SCRIPTS) {
    const n = text.match(re)?.length ?? 0;
    total += n;
    if (n > bestN) {
      best = lang;
      bestN = n;
    }
  }
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  // Formulae and English terms may be mixed in: the Indic script must carry at least as many letters as the Latin text.
  return best && total >= latin * 0.5 ? best : null;
}

/**
 * Language of this turn. `picker` is the default (the language chosen in settings); `sttCode` is the recogniser's
 * detected_language_code when there is one. Devanagari is Hindi unless the picker (or the recogniser) says Marathi.
 */
export function detectLanguage(text: string, picker: LanguageCode, sttCode?: string | null): LanguageCode {
  const s = scriptLanguage(text);
  if (s === "hi-IN") return picker === "mr-IN" || sttCode === "mr-IN" ? "mr-IN" : "hi-IN";
  if (s) return s;
  // Latin letters only: trust a recogniser that heard another Indic language (it romanised it), then Hinglish.
  if (isLang(sttCode) && sttCode !== "en-IN" && /[A-Za-z]/.test(text) && sttCode !== picker && picker === "en-IN") return sttCode;
  if (looksLikeHinglish(text) && (picker === "en-IN" || picker === "hi-IN" || picker === "mr-IN")) return "hi-IN";
  // The recogniser heard English (lib/stt-language.ts), and the words are not Hinglish: answer in English.
  if (sttCode === "en-IN" && /[A-Za-z]/.test(text)) return "en-IN";
  return picker;
}
