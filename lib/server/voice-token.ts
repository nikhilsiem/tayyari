// Short-lived HMAC tokens that let a browser open a WebSocket to the voice relay
// (services/voice-relay) without ever seeing SARVAM_API_KEY.
//
//   token = "v1." + base64url(JSON payload) + "." + base64url(HMAC-SHA256(secret, "v1." + payloadB64))
//   payload = { iat, exp, n }   (unix seconds; n = random nonce)
//
// Minted by POST /api/voice-token with VOICE_RELAY_SECRET; verified by the relay with the same secret.
// The relay keeps a copy of this logic in services/voice-relay/src/token.mjs (it ships as a separate
// Docker image); voice-token.test.ts checks that the two stay interoperable.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const TOKEN_VERSION = "v1";
/** The token only has to be valid at the WebSocket handshake; the relay bounds the session itself. */
export const DEFAULT_TOKEN_TTL_S = 60;
const MAX_TTL_S = 15 * 60;
/** Tolerated clock skew between Vercel and the relay host. */
export const CLOCK_SKEW_S = 5;

export interface TokenPayload {
  iat: number;
  exp: number;
  n: string;
}

export type VerifyResult = { ok: true; payload: TokenPayload } | { ok: false; reason: "malformed" | "bad_signature" | "expired" | "not_yet_valid" };

const b64u = (b: Buffer): string => b.toString("base64url");

function sign(secret: string, body: string): Buffer {
  return createHmac("sha256", secret).update(body).digest();
}

/** Mint a token. `nowS` is injectable for tests. */
export function mintVoiceToken(secret: string, ttlS = DEFAULT_TOKEN_TTL_S, nowS = Math.floor(Date.now() / 1000)): { token: string; expiresAt: number } {
  if (!secret) throw new Error("voice_token_secret_missing");
  const ttl = Math.min(MAX_TTL_S, Math.max(1, Math.floor(ttlS)));
  const payload: TokenPayload = { iat: nowS, exp: nowS + ttl, n: b64u(randomBytes(9)) };
  const body = `${TOKEN_VERSION}.${b64u(Buffer.from(JSON.stringify(payload)))}`;
  return { token: `${body}.${b64u(sign(secret, body))}`, expiresAt: payload.exp };
}

/** Verify signature and expiry in constant time. Never throws. */
export function verifyVoiceToken(secret: string, token: unknown, nowS = Math.floor(Date.now() / 1000)): VerifyResult {
  if (!secret || typeof token !== "string" || token.length > 512) return { ok: false, reason: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION || !parts[1] || !parts[2]) return { ok: false, reason: "malformed" };
  const body = `${parts[0]}.${parts[1]}`;
  const given = Buffer.from(parts[2], "base64url");
  const want = sign(secret, body);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return { ok: false, reason: "bad_signature" };
  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as TokenPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!Number.isFinite(payload?.exp) || !Number.isFinite(payload?.iat)) return { ok: false, reason: "malformed" };
  if (nowS > payload.exp) return { ok: false, reason: "expired" };
  if (payload.iat > nowS + CLOCK_SKEW_S) return { ok: false, reason: "not_yet_valid" };
  return { ok: true, payload };
}
