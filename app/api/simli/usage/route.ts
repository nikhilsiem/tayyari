import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { simliStudentId } from "@/lib/server/simli";
import { canUseSimli, recordSimliUsage } from "@/lib/server/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Longest single report we accept: the session ceiling plus slack. Larger numbers are clamped, not trusted. */
const MAX_REPORT_SEC = 900;

/** POST /api/simli/usage { seconds } -> { remainingMin }. Sent when a Simli session ends (sendBeacon on page close). */
export async function POST(req: Request): Promise<Response> {
  const ip = clientIp(req);
  if (!rateLimit(`simli-usage:${ip}`, 60, 20)) return tooManyRequests();
  let seconds = 0;
  try {
    const body = (await req.json()) as { seconds?: unknown };
    seconds = Number(body.seconds);
  } catch {
    return jsonError("bad_request", 400);
  }
  if (!Number.isFinite(seconds) || seconds < 0) return jsonError("bad_request", 400);
  const id = simliStudentId(req, ip);
  await recordSimliUsage(id, Math.min(seconds, MAX_REPORT_SEC));
  const gate = await canUseSimli(id);
  return Response.json({ remainingMin: gate.remainingMin }, { headers: { "Cache-Control": "no-store" } });
}
