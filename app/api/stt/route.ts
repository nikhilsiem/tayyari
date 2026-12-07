import type { STTResponse } from "@/lib/types";
import { getProviderConfig } from "@/lib/server/llm";
import { GnaniError, gnaniTranscribe } from "@/lib/server/gnani";
import { groqTranscribe, useGroqStt } from "@/lib/server/groq-stt";
import { isFreeMode } from "@/lib/server/provider";
import { preconnectSarvam, SarvamError, transcribe } from "@/lib/server/sarvam";
import { clientIp, isLanguage, jsonError, LIMITS, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/stt multipart {audio, language} -> {text, language}. Sarvam saaras:v3 or, in free mode, Gnani prisma-v3.0; clips < 30 s. */
export async function POST(req: Request): Promise<Response> {
  console.info("[stt] request");
  if (!getProviderConfig().serverSTT) return jsonError("no_server_stt", 503);
  if (!(await sharedRateLimit(`stt:${clientIp(req)}`, 40, 15))) return tooManyRequests();
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.maxAudioBytes + 100_000) return jsonError("audio_too_large", 413);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError("invalid_form", 400);
  }
  const audio = form.get("audio");
  const language = form.get("language");
  if (!(audio instanceof Blob) || audio.size === 0) return jsonError("no_audio", 400);
  if (audio.size > LIMITS.maxAudioBytes) return jsonError("audio_too_large", 413);
  if (!isLanguage(language)) return jsonError("invalid_language", 400);
  if (!isFreeMode()) preconnectSarvam(1); // spare warm socket for the chat/TTS calls that follow
  const type = audio.type || "audio/webm";
  const ext = type.includes("wav") ? "wav" : type.includes("ogg") ? "ogg" : type.includes("mp4") || type.includes("m4a") ? "m4a" : type.includes("mpeg") ? "mp3" : "webm";
  const name = (audio as File).name && (audio as File).name !== "blob" ? (audio as File).name : `speech.${ext}`;
  try {
    let out: STTResponse | null = null;
    if (isFreeMode() && useGroqStt(language)) {
      // STT_PROVIDER=groq|auto: Whisper first (faster, and Gnani's single request slot stays free); any failure -> Gnani.
      try {
        out = await groqTranscribe(audio, language, name, req.signal);
      } catch (e) {
        if (req.signal.aborted) throw e;
        console.warn("[stt] groq failed, using gnani:", (e as Error).message);
      }
    }
    out ??= isFreeMode() ? await gnaniTranscribe(audio, language, name, req.signal) : await transcribe(audio, name, language, req.signal);
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof SarvamError || e instanceof GnaniError ? e.status : 502;
    console.error("[stt]", (e as Error).message);
    return jsonError("stt_failed", status === 429 || status === 503 ? status : 502);
  }
}
