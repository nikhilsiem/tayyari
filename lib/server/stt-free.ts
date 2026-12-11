// Free-mode speech to text with the student's real language (docs/ARCHITECTURE.md, "Speech language"). The picker is a
// hint only:
//   1. Whisper (fast) for a Hindi or English picker, Gnani for the others; both listen for the language spoken.
//   2. Whisper heard Tamil, Telugu, Kannada, Bengali or Marathi: Gnani for that language (stronger there; Whisper's text
//      can carry stray letters of other scripts).
//   3. Hindi written in Urdu script: Gnani with a Hindi hint (Whisper keeps the Urdu script even with Hindi forced).
//   4. A language the app does not speak: a second opinion from the other recogniser, and if it agrees, English.
//   5. Last check: the text must be in the script of the language it is marked with (scriptFits). If it is not
//      (Gurmukhi marked English, Urdu script marked Hindi), English is asked for once more, and failing that the
//      answer is empty text: the student is asked to say it again, never shown a script they did not ask for.
// Steps after the first share one deadline (10 s, inside the client's 25 s) and return the best text so far when it
// passes. Any Whisper error on the first step falls back to Gnani, as before.
import { hasArabicScript, scriptFits } from "../stt-language";
import type { LanguageCode, STTResponse } from "../types";
import { gnaniEnglish, gnaniTranscribe } from "./gnani";
import { groqDetect, groqForced, useGroqStt } from "./groq-stt";

const hasWhisper = (): boolean => useGroqStt("en-IN");
/** Languages where Gnani transcribes better than Whisper (scripts/voice-bench). */
const GNANI_BETTER: readonly LanguageCode[] = ["ta-IN", "te-IN", "kn-IN", "bn-IN", "mr-IN"];
/** Time for every step after the first, together (STT_FALLBACK_MS overrides, for tests). */
const fallbackMs = (): number => Number(process.env.STT_FALLBACK_MS) || 10_000;

export async function freeTranscribe(audio: Blob, language: LanguageCode, name: string, signal?: AbortSignal): Promise<STTResponse> {
  const out = await heard(audio, language, name, signal);
  if (!out.text || scriptFits(out.text, (out.language ?? "en-IN") as LanguageCode)) return out;
  console.info(`[stt] ${out.language} text in another script; asking for english`);
  const deadline = AbortSignal.timeout(fallbackMs());
  const later = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const tries = hasWhisper() ? [() => groqForced(audio, "en-IN", name, later), () => gnaniEnglish(audio, name, later)] : [() => gnaniEnglish(audio, name, later)];
  for (const t of tries) {
    const en = await t().catch(() => null);
    if (en?.text && scriptFits(en.text, "en-IN")) return { text: en.text, language: "en-IN" };
    if (later.aborted) break;
  }
  return { text: "", language: "en-IN" };
}

async function heard(audio: Blob, language: LanguageCode, name: string, signal?: AbortSignal): Promise<STTResponse> {
  const later = (): AbortSignal => (signal ? AbortSignal.any([signal, deadline]) : deadline);
  let deadline = AbortSignal.timeout(60_000);
  if (useGroqStt(language)) {
    let w: Awaited<ReturnType<typeof groqDetect>>;
    try {
      w = await groqDetect(audio, name, signal);
    } catch (e) {
      if (signal?.aborted) throw e;
      console.warn("[stt] groq failed, using gnani:", (e as Error).message);
      return gnaniPath(audio, language, name, signal);
    }
    deadline = AbortSignal.timeout(fallbackMs());
    const best: STTResponse = { text: w.text, language: w.language };
    if (!w.text) return best;
    if (!w.retry) {
      if (!GNANI_BETTER.includes(w.language)) return best;
      const g = await gnaniTranscribe(audio, w.language, name, later()).catch(() => null);
      return g?.supported && g.text ? { text: g.text, language: g.language } : best;
    }
    if (w.retry === "hi-IN") {
      console.info(`[stt] whisper wrote ${w.detected ?? "?"} script; asking gnani for hindi`);
      const g = await gnaniTranscribe(audio, "hi-IN", name, later()).catch(() => null);
      if (g?.supported && g.text && !hasArabicScript(g.text)) return { text: g.text, language: g.language };
      // Gnani down or unsure: last try, Whisper with Hindi forced.
      const again = await groqForced(audio, "hi-IN", name, later()).catch(() => null);
      return again?.text && !hasArabicScript(again.text) ? again : best;
    }
    console.info(`[stt] whisper heard ${w.detected ?? "?"}, not ours; asking gnani`);
    const g = await gnaniTranscribe(audio, "en-IN", name, later()).catch(() => null);
    if (g?.supported && g.text) return { text: g.text, language: g.language };
    const en = await groqForced(audio, "en-IN", name, later()).catch(() => null);
    return en?.text ? en : best;
  }
  return gnaniPath(audio, language, name, signal);
}

async function gnaniPath(audio: Blob, language: LanguageCode, name: string, signal?: AbortSignal): Promise<STTResponse> {
  const g = await gnaniTranscribe(audio, language, name, signal);
  if (g.supported && g.language === "hi-IN" && language !== "hi-IN" && /[A-Za-z]/.test(g.text) && hasWhisper()) {
    // Hindi heard with another picker: Gnani's hint was wrong and it writes English words in Latin; Whisper writes Hindi.
    const w = await groqDetect(audio, name, signal).catch(() => null);
    if (w?.text && w.language === "hi-IN" && !w.retry) return { text: w.text, language: "hi-IN" };
  }
  if (g.supported) return { text: g.text, language: g.language };
  console.info(`[stt] gnani heard ${g.language ?? "?"}, not ours; english`);
  const deadline = AbortSignal.timeout(fallbackMs());
  const later = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const best: STTResponse = { text: g.text, language: "en-IN" };
  if (hasWhisper()) {
    const w = await groqDetect(audio, name, later).catch(() => null);
    if (w && w.text && !w.retry) return { text: w.text, language: w.language };
    const en = await groqForced(audio, "en-IN", name, later).catch(() => null);
    if (en?.text) return en;
  }
  const en = await gnaniEnglish(audio, name, later).catch(() => null);
  return en?.text ? en : best;
}
