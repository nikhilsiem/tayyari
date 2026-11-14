import { getProviderConfig } from "@/lib/server/llm";
import { GnaniError, gnaniSpeak, gnaniSpeakStream, gnaniTtsMode } from "@/lib/server/gnani";
import { isFreeMode } from "@/lib/server/provider";
import { SarvamError, ttsStream } from "@/lib/server/sarvam";
import { teacherIdFromRequest } from "@/lib/teachers/auth";
import { canTalkTo, getTeacher } from "@/lib/teachers/registry";
import { clientIp, isLanguage, jsonError, LIMITS, rateLimit, tooManyRequests } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/tts/stream?text=&lang= -> audio/mpeg, streamed straight from Sarvam's
 * /text-to-speech/stream with no buffering. GET so that `<audio src>` can play it progressively
 * (voice mode requests one sentence at a time; see lib/client/voice-session.ts).
 */
export async function GET(req: Request): Promise<Response> {
  console.info("[tts/stream] request");
  if (!getProviderConfig().serverTTS) return jsonError("no_server_tts", 503);
  // Sentence-level calls: a single voice reply makes 2-5 requests.
  if (!rateLimit(`ttss:${clientIp(req)}`, 120, 40)) return tooManyRequests();
  const url = new URL(req.url);
  const text = (url.searchParams.get("text") ?? "").replace(/\s+/g, " ").trim();
  const lang = url.searchParams.get("lang");
  if (!text) return jsonError("empty_text", 400);
  if (text.length > LIMITS.maxTtsStreamChars) return jsonError("text_too_long", 400);
  if (!isLanguage(lang)) return jsonError("invalid_language", 400);

  // Another teacher's voice (live teachers for students; a teacher can always hear their own).
  let voice: string | undefined;
  const wanted = url.searchParams.get("teacher");
  if (wanted && wanted !== "vigya") {
    const t = await getTeacher(wanted.slice(0, 32));
    if (!t || !canTalkTo(t, await teacherIdFromRequest(req))) return jsonError("unknown_teacher", 404);
    voice = t.voice;
  }

  let body!: BodyInit;
  let contentType = "audio/mpeg";
  try {
    if (isFreeMode()) {
      // Gnani: SSE streaming (first audio in ~0.5 s instead of 1-3 s) piped as progressive MP3; if the stream
      // cannot start, one whole-sentence REST call (also GNANI_TTS_MODE=rest).
      let streamed = false;
      if (gnaniTtsMode() === "sse") {
        try {
          const out = await gnaniSpeakStream(text, lang, req.signal, voice);
          body = out.stream;
          contentType = out.contentType;
          streamed = true;
        } catch (e) {
          if (req.signal.aborted) throw e;
          console.warn("[tts/stream] sse failed, using rest:", (e as Error).message);
        }
      }
      if (!streamed) {
        const out = await gnaniSpeak(text, lang, req.signal, voice);
        body = out.audio as BodyInit;
        contentType = out.contentType;
      }
    } else body = await ttsStream(text, lang, req.signal);
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    const status = e instanceof SarvamError || e instanceof GnaniError ? e.status : 502;
    console.error("[tts/stream]", (e as Error).message);
    return jsonError("tts_failed", status === 429 || status === 503 ? status : 502);
  }
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
