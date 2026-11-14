// Speech to text for teachers' recordings: Groq Whisper (same key as the chat model), which hears any of our
// languages and can auto-detect when the language is unknown. Slices are cut in the browser (see app/teach).
import { cleanWhisperText, groqSttModel } from "@/lib/server/groq-stt";

const base = (): string | null => {
  const b = (process.env.GROQ_STT_BASE ?? process.env.REASONING_API_BASE ?? "").trim().replace(/\/$/, "");
  return /groq\.com/i.test(b) ? b : null;
};
const key = (): string | undefined => process.env.GROQ_STT_KEY?.trim() || process.env.REASONING_API_KEY?.trim() || undefined;

export async function transcribeLong(audio: Blob, lang: string): Promise<string> {
  const b = base();
  const k = key();
  if (!b || !k) throw new Error("stt_not_configured");
  const form = new FormData();
  form.append("file", audio, "slice.wav");
  form.append("model", groqSttModel());
  if (/^[a-z]{2}(-[A-Z]{2})?$/.test(lang)) form.append("language", lang.slice(0, 2));
  form.append("response_format", "json");
  form.append("temperature", "0");
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${b}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${k}` }, body: form, signal: AbortSignal.timeout(50_000) });
    if (res.status === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`whisper ${res.status}`);
    return cleanWhisperText(((await res.json()) as { text?: string }).text ?? "");
  }
  throw new Error("whisper_busy");
}
