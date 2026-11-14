import { after } from "next/server";
import { buildMessages } from "@/lib/prompts";
import { checkChatQuota, recordUsage, studentCode } from "@/lib/server/pilot";
import { getProviderConfig, LLMError, streamChat } from "@/lib/server/llm";
import { routerMode } from "@/lib/server/router";
import { isFreeMode } from "@/lib/server/provider";
import { preconnectSarvam } from "@/lib/server/sarvam";
import { teacherIdFromRequest } from "@/lib/teachers/auth";
import { searchKnowledge } from "@/lib/teachers/knowledge";
import { canTalkTo, getTeacher } from "@/lib/teachers/registry";
import { clientIp, jsonError, LIMITS, parseChatRequest, rateLimit, tooManyRequests } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request): Promise<Response> {
  console.info("[chat] request");
  if (!getProviderConfig().serverLLM) return jsonError("no_server_llm", 503);
  // A voice call sends a turn every few seconds (and barge-ins abort and resend), so allow bursts.
  if (!rateLimit(`chat:${clientIp(req)}`, 20, 10)) return tooManyRequests();

  // Pilot: a student's daily answer limit (the middleware has already checked the signed cookie).
  const pilotStudent = studentCode(req);
  if (pilotStudent) {
    const q = await checkChatQuota(pilotStudent);
    if (!q.ok) {
      return jsonError(q.reason === "daily_limit" ? "daily_limit" : "pilot_inactive", q.reason === "daily_limit" ? 429 : 403, {
        used: q.student?.usedToday ?? 0,
        cap: q.student?.dailyCap ?? 0,
      });
    }
  }

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > LIMITS.maxImageBytes * 1.5 + 200_000) return jsonError("body_too_large", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("invalid_json", 400);
  }
  const parsed = parseChatRequest(body);
  if (typeof parsed === "string") return jsonError(parsed, 400);

  const lastUser = parsed.messages[parsed.messages.length - 1]!.content;
  const voice = parsed.mode === "voice";
  if (voice && !isFreeMode()) preconnectSarvam(1); // the first TTS request follows within ~0.5 s
  // Voice mode: fewer reference snippets keep the prompt short and the first token fast.
  // Voice skips the LLM keyword rewrite unless the alias map found nothing (latency); both fall back quietly.
  // Which teacher answers: Vigya by default; another live teacher when the request names one; a teacher can always
  // try their own (portal preview, signed-in teacher cookie).
  const wanted = typeof (body as { teacher?: unknown }).teacher === "string" ? ((body as { teacher: string }).teacher.slice(0, 32)) : null;
  const teacher = await getTeacher(wanted);
  if (!teacher) return jsonError("unknown_teacher", 404);
  if (!canTalkTo(teacher, wanted ? await teacherIdFromRequest(req) : null)) return jsonError("teacher_not_live", 403);
  const found = await searchKnowledge(teacher, lastUser, { k: voice ? 2 : 4, voice });
  const messages = buildMessages(parsed, found.snippets, { retrievalConfidence: found.confidence, teacher });

  let result: Awaited<ReturnType<typeof streamChat>>;
  try {
    // x-vigya-student is an opaque id for the per-student daily budget guard (lib/server/router.ts);
    // there are no accounts yet, so it is optional and the default guard allows everything.
    const studentId = req.headers.get("x-vigya-student")?.slice(0, 64) || undefined;
    result = await streamChat(messages, { signal: req.signal, mode: parsed.mode, studentId });
  } catch (e) {
    const err = e instanceof LLMError ? e : new LLMError(String(e));
    console.error("[chat]", err.message);
    return jsonError(err.status === 503 ? "no_server_llm" : err.status === 429 ? "llm_busy" : "llm_unavailable", err.status === 429 ? 429 : err.status === 503 ? 503 : 502);
  }

  if (pilotStudent) after(() => recordUsage(pilotStudent, "chat")); // counts answers that actually started

  const encoder = new TextEncoder();
  const iter = result.stream;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await iter.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch (e) {
        console.error("[chat] stream error", (e as Error).message);
        controller.close();
      }
    },
    async cancel() {
      await iter.return(undefined);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-Vigya-Provider": result.provider.id,
      "X-Vigya-Router": voice ? "voice" : routerMode(),
    },
  });
}
