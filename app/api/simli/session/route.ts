import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { mintSimliToken, simliConfigured, simliStudentId, SimliTokenError } from "@/lib/server/simli";
import { canUseSimli } from "@/lib/server/usage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/simli/session -> { sessionToken, maxSessionSec, remainingMin }
 *  503 simli_unavailable  SIMLI_API_KEY / SIMLI_FACE_ID not set: the client keeps the canvas avatar.
 *  402 cap_reached        this student used this month's minutes (body has remainingMin: 0).
 *  502 simli_error        Simli refused or was unreachable.
 * The API key never leaves the server; the token is short-lived and its length is bounded by the minutes left.
 */
export async function POST(req: Request): Promise<Response> {
  if (!simliConfigured()) return jsonError("simli_unavailable", 503);
  const ip = clientIp(req);
  // A call needs a token per (re)connect; this only stops scripted abuse.
  if (!rateLimit(`simli:${ip}`, 20, 8)) return tooManyRequests();
  const id = simliStudentId(req, ip);
  const gate = await canUseSimli(id);
  if (!gate.ok) return jsonError("cap_reached", 402, { remainingMin: 0 });
  try {
    const { sessionToken, maxSessionSec } = await mintSimliToken(gate.remainingMin * 60);
    return Response.json({ sessionToken, maxSessionSec, remainingMin: gate.remainingMin }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof SimliTokenError ? e.status : 502;
    return jsonError(status === 503 ? "simli_unavailable" : "simli_error", status);
  }
}
