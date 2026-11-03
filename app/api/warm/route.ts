import { preconnectSarvam } from "@/lib/server/sarvam";
import { clientIp, rateLimit } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/warm -> 204. The voice engine calls this while the student is still speaking so the
 * server already holds warm connections to Sarvam when STT, chat and TTS requests arrive.
 */
export function POST(req: Request): Response {
  if (rateLimit(`warm:${clientIp(req)}`, 60, 20)) preconnectSarvam(2);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
