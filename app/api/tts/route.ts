import type { LanguageCode } from "@/lib/types";
import { getProviderConfig } from "@/lib/server/llm";
import { GnaniError, gnaniSpeak } from "@/lib/server/gnani";
import { isFreeMode } from "@/lib/server/provider";
import { concatBytes, chunkText, SarvamError, stripId3, synthesize } from "@/lib/server/sarvam";
import { requestTeacherId, resolveTeacher } from "@/lib/server/teachers";
import { meter, overVoiceCap } from "@/lib/server/cost-meter";
import { later } from "@/lib/server/later";
import { rawStudentId } from "@/lib/server/student-id";
import { studentHash } from "@/lib/server/teacher-stats";
import { clientIp, isLanguage, jsonError, LIMITS, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/tts {text, language} -> audio/mpeg.
 * Sarvam voice from ttsVoice() (persona default bulbul:v3 + simran, env-overridable) returns base64 MP3; text longer than the
 * 2500-char per-request limit is split by sentence and the MP3 chunks are concatenated into
 * one response (MP3 frames are self-contained, so the result plays as one file).
 */
const SHORT_CACHE = new Map<string, Uint8Array>();

export async function POST(req: Request): Promise<Response> {
  if (!getProviderConfig().serverTTS) return jsonError("no_server_tts", 503);
  if (!(await sharedRateLimit(`tts:${clientIp(req)}`, 20, 10))) return tooManyRequests();
  let body: { text?: unknown; language?: unknown; teacherId?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError("invalid_json", 400);
  }
  if (typeof body.text !== "string" || !body.text.trim()) return jsonError("empty_text", 400);
  if (body.text.length > LIMITS.maxTtsChars) return jsonError("text_too_long", 400);
  if (!isLanguage(body.language)) return jsonError("invalid_language", 400);
  const speaker = await resolveTeacher(requestTeacherId(req, (body as { teacherId?: unknown }).teacherId));
  const voiceId = speaker.voiceId;
  const text = body.text;
  // Cost per active student (lib/server/cost-meter.ts).
  const meterTts = (cached: boolean) =>
    later("meter", async () => meter(speaker.id, studentHash(speaker.id, await rawStudentId(req)), cached ? { tts_cached_chars: text.length } : { tts_chars: text.length }));
  // Short fixed phrases (the call's "hmm, achha" acknowledgements) are cached per voice: Gnani serves one request at
  // a time, so they must not compete with real replies after the first synthesis.
  const cacheKey = body.text.length <= 40 ? `${voiceId}|${body.language}|${body.text}` : null;
  const hit = cacheKey ? SHORT_CACHE.get(cacheKey) : undefined;
  if (hit) meterTts(true);
  if (hit) return new Response(hit as BodyInit, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(hit.length), "Cache-Control": "no-store" } });
  // The month's paid-speech budget (VOICE_CAP_CHARS, off by default): past it the browser voice speaks instead.
  if (await overVoiceCap(speaker.id, studentHash(speaker.id, await rawStudentId(req)))) return jsonError("voice_cap", 429);
  try {
    const audio = isFreeMode() ? await speakGnani(body.text, body.language, req.signal, voiceId) : await synthesize(body.text, body.language, req.signal, voiceId);
    meterTts(false);
    if (cacheKey) {
      if (SHORT_CACHE.size > 200) SHORT_CACHE.delete(SHORT_CACHE.keys().next().value!);
      SHORT_CACHE.set(cacheKey, audio);
    }
    return new Response(audio as BodyInit, {
      headers: { "Content-Type": "audio/mpeg", "Content-Length": String(audio.length), "Cache-Control": "no-store" },
    });
  } catch (e) {
    const status = e instanceof SarvamError || e instanceof GnaniError ? e.status : 502;
    console.error("[tts]", (e as Error).message);
    return jsonError("tts_failed", status === 400 || status === 429 || status === 503 ? status : 502);
  }
}

/** Free mode: Gnani takes short texts, so split by sentence and join the MP3 parts. */
async function speakGnani(text: string, language: LanguageCode, signal: AbortSignal, voiceId?: string): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for (const chunk of chunkText(text, 500)) parts.push((await gnaniSpeak(chunk, language, signal, voiceId)).audio);
  return concatBytes(parts.map((p, i) => (i === 0 ? p : stripId3(p))));
}
