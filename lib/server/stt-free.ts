// Free-mode speech to text with the student's real language (docs/ARCHITECTURE.md, speech). The picker is a hint only:
//   1. Whisper (fast) for a Hindi or English picker, Gnani for the others; both listen for the language spoken.
//   2. Hindi written in Urdu script: Gnani with a Hindi hint (Whisper keeps the Urdu script even with Hindi forced).
//   3. A language the app does not speak: a second opinion from the other recogniser, and if it agrees, English.
// Any Whisper error falls back to Gnani, as before.
import { hasArabicScript } from "../stt-language";
import type { LanguageCode, STTResponse } from "../types";
import { gnaniEnglish, gnaniTranscribe } from "./gnani";
import { groqDetect, groqForced, useGroqStt } from "./groq-stt";

const hasWhisper = (): boolean => useGroqStt("en-IN");

export async function freeTranscribe(audio: Blob, language: LanguageCode, name: string, signal?: AbortSignal): Promise<STTResponse> {
  if (useGroqStt(language)) {
    try {
      const w = await groqDetect(audio, name, signal);
      if (!w.text || !w.retry) return { text: w.text, language: w.language };
      if (w.retry === "hi-IN") {
        console.info(`[stt] whisper wrote ${w.detected ?? "?"} script; asking gnani for hindi`);
        const g = await gnaniTranscribe(audio, "hi-IN", name, signal).catch(() => null);
        if (g?.supported && g.text && !hasArabicScript(g.text)) return { text: g.text, language: g.language };
        // Gnani down or unsure: last try, Whisper with Hindi forced.
        const again = await groqForced(audio, "hi-IN", name, signal).catch(() => null);
        return again?.text && !hasArabicScript(again.text) ? again : { text: w.text, language: "hi-IN" };
      }
      console.info(`[stt] whisper heard ${w.detected ?? "?"}, not ours; asking gnani`);
      const g = await gnaniTranscribe(audio, "en-IN", name, signal).catch(() => null);
      if (g?.supported && g.text) return { text: g.text, language: g.language };
      return await groqForced(audio, "en-IN", name, signal);
    } catch (e) {
      if (signal?.aborted) throw e;
      console.warn("[stt] groq failed, using gnani:", (e as Error).message);
    }
  }
  const g = await gnaniTranscribe(audio, language, name, signal);
  if (g.supported) return { text: g.text, language: g.language };
  console.info(`[stt] gnani heard ${g.language ?? "?"}, not ours; english`);
  if (hasWhisper()) {
    const w = await groqDetect(audio, name, signal).catch(() => null);
    if (w && w.text && !w.retry) return { text: w.text, language: w.language };
    return await groqForced(audio, "en-IN", name, signal).catch(() => gnaniEnglish(audio, name, signal));
  }
  return gnaniEnglish(audio, name, signal);
}
