// POST /api/teachers/transcribe (multipart: file) -> { text }
// A teacher's class recording or a 1-2 minute voice sample, turned into text for their notes (Groq Whisper, language
// detected, so Hinglish and regional languages come out as spoken). Used while creating or editing a teacher.
// 4 MB keeps under Vercel's request body limit: about 2 hours of the in-browser recorder's 24 kbps Opus, or ~4 min of MP3.
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { groqTranscribe } from "@/lib/server/groq-stt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TRANSCRIBE_MAX_BYTES = 4_000_000;

export async function POST(req: Request): Promise<Response> {
  if (!(await sharedRateLimit(`transcribe:${clientIp(req)}`, 0.1, 8))) return tooManyRequests();
  if (Number(req.headers.get("content-length") ?? 0) > TRANSCRIBE_MAX_BYTES + 10_000) return jsonError("too_large", 413);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob) || file.size < 1000) return jsonError("no_audio", 400);
  if (file.size > TRANSCRIBE_MAX_BYTES) return jsonError("too_large", 413);
  const name = file instanceof File && file.name ? file.name : "recording.webm";
  try {
    const r = await groqTranscribe(file, "en-IN", name, req.signal, 55_000); // en-IN: let Whisper detect the language
    if (!r.text) return jsonError("no_speech", 422);
    return Response.json({ text: r.text });
  } catch (e) {
    const msg = (e as Error).message;
    console.error("[transcribe]", msg);
    return jsonError(/not_configured/.test(msg) ? "not_configured" : "unavailable", 503);
  }
}
