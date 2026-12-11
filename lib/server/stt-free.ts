// Free-mode speech to text with the student's real language (docs/ARCHITECTURE.md, speech). The picker is a hint only:
//   1. Whisper (fast) for a Hindi or English picker, Gnani for the others; both listen for the language spoken.
//   2. Hindi written in Urdu script is transcribed again as Hindi (inside groqTranscribe / gnaniTranscribe).
//   3. A language the app does not speak: a second opinion from the other recogniser, and if it agrees, English.
// Any Whisper error falls back to Gnani, as before.
import type { LanguageCode, STTResponse } from "../types";
import { gnaniEnglish, gnaniTranscribe } from "./gnani";
import { groqEnglish, groqTranscribe, useGroqStt } from "./groq-stt";

const hasWhisper = (): boolean => useGroqStt("en-IN");

export async function freeTranscribe(audio: Blob, language: LanguageCode, name: string, signal?: AbortSignal): Promise<STTResponse> {
  if (useGroqStt(language)) {
    try {
      const w = await groqTranscribe(audio, language, name, signal);
      if (w.supported) return { text: w.text, language: w.language };
      console.info(`[stt] whisper heard ${w.language ?? "?"}, not ours; asking gnani`);
      const g = await gnaniTranscribe(audio, "en-IN", name, signal).catch(() => null);
      if (g?.supported && g.text) return { text: g.text, language: g.language };
      return await groqEnglish(audio, name, signal);
    } catch (e) {
      if (signal?.aborted) throw e;
      console.warn("[stt] groq failed, using gnani:", (e as Error).message);
    }
  }
  const g = await gnaniTranscribe(audio, language, name, signal);
  if (g.supported) return { text: g.text, language: g.language };
  console.info(`[stt] gnani heard ${g.language ?? "?"}, not ours; english`);
  if (hasWhisper()) {
    const w = await groqTranscribe(audio, language, name, signal).catch(() => null);
    if (w?.supported && w.text) return { text: w.text, language: w.language };
    return await groqEnglish(audio, name, signal).catch(() => gnaniEnglish(audio, name, signal));
  }
  return gnaniEnglish(audio, name, signal);
}
