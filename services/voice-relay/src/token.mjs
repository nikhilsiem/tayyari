// Verify (and, for tests/tools, mint) the HMAC tokens issued by the Next route /api/voice-token.
// Mirrors lib/server/voice-token.ts in the main app: keep the two in sync (voice-token.test.ts checks).
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const TOKEN_VERSION = "v1";
export const CLOCK_SKEW_S = 5;
const MAX_TTL_S = 15 * 60;

const b64u = (b) => b.toString("base64url");
const sign = (secret, body) => createHmac("sha256", secret).update(body).digest();

export function mintVoiceToken(secret, ttlS = 60, nowS = Math.floor(Date.now() / 1000)) {
  if (!secret) throw new Error("voice_token_secret_missing");
  const ttl = Math.min(MAX_TTL_S, Math.max(1, Math.floor(ttlS)));
  const payload = { iat: nowS, exp: nowS + ttl, n: b64u(randomBytes(9)) };
  const body = `${TOKEN_VERSION}.${b64u(Buffer.from(JSON.stringify(payload)))}`;
  return { token: `${body}.${b64u(sign(secret, body))}`, expiresAt: payload.exp };
}

/** @returns {{ok: true, payload: {iat: number, exp: number, n: string}} | {ok: false, reason: string}} */
export function verifyVoiceToken(secret, token, nowS = Math.floor(Date.now() / 1000)) {
  if (!secret || typeof token !== "string" || token.length > 512) return { ok: false, reason: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION || !parts[1] || !parts[2]) return { ok: false, reason: "malformed" };
  const body = `${parts[0]}.${parts[1]}`;
  const given = Buffer.from(parts[2], "base64url");
  const want = sign(secret, body);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return { ok: false, reason: "bad_signature" };
  let payload;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!Number.isFinite(payload?.exp) || !Number.isFinite(payload?.iat)) return { ok: false, reason: "malformed" };
  if (nowS > payload.exp) return { ok: false, reason: "expired" };
  if (payload.iat > nowS + CLOCK_SKEW_S) return { ok: false, reason: "not_yet_valid" };
  return { ok: true, payload };
}
