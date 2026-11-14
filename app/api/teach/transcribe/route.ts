import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { teacherFromRequest } from "@/lib/teachers/auth";
import { transcribeLong } from "@/lib/teachers/transcribe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * POST audio/wav (a slice of a lecture, up to ~2 minutes, cut in the browser) -> { text }.
 * The portal sends a recording slice by slice and joins the text; Whisper (Groq) does the listening.
 */
export async function POST(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  if (!rateLimit(`teach-stt:${t.id}`, 40, 20)) return tooManyRequests();
  const lang = new URL(req.url).searchParams.get("lang") ?? "";
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length < 1000 || buf.length > MAX_BYTES) return jsonError("bad_size", 413);
  try {
    const text = await transcribeLong(new Blob([buf], { type: "audio/wav" }), lang);
    return Response.json({ text }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[teach/transcribe]", (e as Error).message, clientIp(req));
    return jsonError("transcribe_failed", 502);
  }
}
