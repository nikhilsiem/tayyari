// POST { rating: -1|1, reason?, question?, answer?, messageId?, language?, mode? } -> stored for the teacher team.
import { NextResponse } from "next/server";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { parseFeedback, saveFeedback, studentCode } from "@/lib/server/pilot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`fb:${clientIp(req)}`, 30, 10)) return tooManyRequests();
  const f = parseFeedback(await req.json().catch(() => null));
  if (!f) return jsonError("invalid_feedback", 400);
  try {
    await saveFeedback(studentCode(req), f);
  } catch (e) {
    console.error("[feedback]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
  return NextResponse.json({ ok: true });
}
