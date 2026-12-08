import { getProviderConfig } from "@/lib/server/llm";
import { GnaniError, gnaniSpeak, gnaniSpeakStream, gnaniTtsMode } from "@/lib/server/gnani";
import { isFreeMode } from "@/lib/server/provider";
import { SarvamError, ttsStream } from "@/lib/server/sarvam";
import { requestTeacherId, resolveTeacher } from "@/lib/server/teachers";
import { meter, overVoiceCap } from "@/lib/server/cost-meter";
import { later } from "@/lib/server/later";
import { rawStudentId } from "@/lib/server/student-id";
import { studentHash } from "@/lib/server/teacher-stats";
import { VOICES } from "@/lib/teachers";
import { clientIp, isLanguage, jsonError, LIMITS, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { after } from "next/server";
import { TTS_CACHE_MAX_CHARS, teeForCache, ttsCacheGet, ttsCacheOn, ttsCachePut, ttsKey } from "@/lib/server/tts-cache";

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
  if (!(await sharedRateLimit(`ttss:${clientIp(req)}`, 120, 40))) return tooManyRequests();
  const url = new URL(req.url);
  const text = (url.searchParams.get("text") ?? "").replace(/\s+/g, " ").trim();
  const lang = url.searchParams.get("lang");
  if (!text) return jsonError("empty_text", 400);
  if (text.length > LIMITS.maxTtsStreamChars) return jsonError("text_too_long", 400);
  if (!isLanguage(lang)) return jsonError("invalid_language", 400);

  // ?voice= previews a catalogue voice (the teacher creator); otherwise the request's teacher.
  const preview = url.searchParams.get("voice");
  const previewing = VOICES.some((v) => v.id === preview);
  const speaker = previewing ? null : await resolveTeacher(requestTeacherId(req));
  const voiceId = previewing ? preview! : speaker!.voiceId;
  // Cost per active student (lib/server/cost-meter.ts). Voice previews in the teacher creator are not a student's.
  const meterTts = (cached: boolean) => {
    if (!speaker) return;
    later("meter", async () => meter(speaker.id, studentHash(speaker.id, await rawStudentId(req)), cached ? { tts_cached_chars: text.length } : { tts_chars: text.length }));
  };
  // Audio cache (lib/server/tts-cache.ts): a sentence already spoken in this voice and language plays at once, free.
  const cacheKey = ttsCacheOn() && text.length <= TTS_CACHE_MAX_CHARS ? ttsKey(isFreeMode() ? "gnani" : "sarvam", voiceId, lang, text) : null;
  if (cacheKey) {
    const hit = await ttsCacheGet(cacheKey);
    if (hit) {
      meterTts(true);
      return new Response(hit.audio as BodyInit, {
        headers: { "Content-Type": hit.contentType, "Content-Length": String(hit.audio.byteLength), "Cache-Control": "private, max-age=86400", "X-Brightor-Tts-Cache": "hit" },
      });
    }
  }
  // The month's paid-speech budget (VOICE_CAP_CHARS, off by default): past it the browser voice speaks instead.
  if (speaker && (await overVoiceCap(speaker.id, studentHash(speaker.id, await rawStudentId(req))))) return jsonError("voice_cap", 429);
  let body!: BodyInit;
  let contentType = "audio/mpeg";
  try {
    if (isFreeMode()) {
      // Gnani: SSE streaming (first audio in ~0.5 s instead of 1-3 s) piped as progressive MP3; if the stream
      // cannot start, one whole-sentence REST call (also GNANI_TTS_MODE=rest).
      let streamed = false;
      if (gnaniTtsMode() === "sse") {
        try {
          const out = await gnaniSpeakStream(text, lang, req.signal, voiceId);
          body = out.stream;
          contentType = out.contentType;
          streamed = true;
        } catch (e) {
          if (req.signal.aborted) throw e;
          console.warn("[tts/stream] sse failed, using rest:", (e as Error).message);
        }
      }
      if (!streamed) {
        const out = await gnaniSpeak(text, lang, req.signal, voiceId);
        body = out.audio as BodyInit;
        contentType = out.contentType;
      }
    } else body = await ttsStream(text, lang, req.signal, voiceId);
    meterTts(false);
  } catch (e) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    const status = e instanceof SarvamError || e instanceof GnaniError ? e.status : 502;
    console.error("[tts/stream]", (e as Error).message);
    return jsonError("tts_failed", status === 429 || status === 503 ? status : 502);
  }
  if (cacheKey) {
    // Store once the whole sentence has gone to the student. after() is registered now (inside the request) and
    // waits for the stream to finish; an aborted stream resolves with nothing and stores nothing.
    const type = contentType;
    let finish!: (audio: Uint8Array | null) => void;
    const done = new Promise<Uint8Array | null>((r) => (finish = r));
    const task = async () => {
      const audio = await Promise.race([done, new Promise<null>((r) => setTimeout(() => r(null), 55_000))]);
      if (audio) await ttsCachePut(cacheKey, { audio, contentType: type });
    };
    try {
      after(task);
    } catch {
      void task(); // outside a Next.js request (unit tests)
    }
    if (body instanceof ReadableStream) body = teeForCache(body as ReadableStream<Uint8Array>, finish, () => finish(null));
    else finish(body instanceof Uint8Array ? body : null);
  }
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      ...(cacheKey ? { "X-Brightor-Tts-Cache": "miss" } : {}),
    },
  });
}
