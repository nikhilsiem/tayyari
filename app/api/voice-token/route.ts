import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { isFreeMode } from "@/lib/server/provider";
import { DEFAULT_TOKEN_TTL_S, mintVoiceToken } from "@/lib/server/voice-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/voice-token -> { token, url, expiresAt } for the streaming-STT relay (services/voice-relay).
 * 503 when VOICE_RELAY_SECRET / VOICE_RELAY_URL are not set: the client then keeps using REST /api/stt.
 * The token is an HMAC over a 60 s expiry; it carries no user data and never contains the Sarvam key.
 */
export function POST(req: Request): Response {
  // The relay is Sarvam-only streaming STT, so it is off in free mode.
  if (isFreeMode()) return jsonError("streaming_unavailable", 503);
  const secret = process.env.VOICE_RELAY_SECRET?.trim();
  const url = process.env.VOICE_RELAY_URL?.trim();
  if (!secret || !url) return jsonError("streaming_unavailable", 503);
  if (!/^wss?:\/\//.test(url)) return jsonError("streaming_unavailable", 503);
  // A call needs one token per (re)connect; this only stops scripted abuse.
  if (!rateLimit(`vtok:${clientIp(req)}`, 30, 10)) return tooManyRequests();
  const { token, expiresAt } = mintVoiceToken(secret, DEFAULT_TOKEN_TTL_S);
  return Response.json({ token, url: url.replace(/\/+$/, ""), expiresAt }, { headers: { "Cache-Control": "no-store" } });
}
