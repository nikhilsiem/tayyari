// Signed session cookie for phone accounts: "<payload>.<HMAC-SHA256>", payload = base64url JSON
// { a: account id, s: status, e: expiry in ms }. WebCrypto only, so the Edge middleware and the Node
// routes share it. The status in the cookie lets the middleware gate without a database call; routes
// that handle a student's data re-check it against the database (consent can be withdrawn).
export const SESSION_COOKIE = "br_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 60; // 60 days

/** profile: name, role or birth year missing. consent: a minor without a parent's consent. ok: may use the app. */
export type SessionStatus = "profile" | "consent" | "ok";
export interface Session {
  accountId: string;
  status: SessionStatus;
  expires: number;
}

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): string {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(pad);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
 * AUTH_SECRET signs sessions and hashes login codes. Without it, local development and tests use a fixed
 * value; a production deployment refuses to sign anything (null), so a missing secret can never be guessed.
 */
export function authSecret(): string | null {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production") return null;
  return "dev-only-auth-secret-not-for-production";
}

export async function signSession(s: Session, secret: string): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ a: s.accountId, s: s.status, e: s.expires })));
  return `${payload}.${await hmac(secret, payload)}`;
}

export async function verifySession(value: string, secret: string, now = Date.now()): Promise<Session | null> {
  const i = value.lastIndexOf(".");
  if (i < 1) return null;
  const payload = value.slice(0, i);
  if (!safeEqual(await hmac(secret, payload), value.slice(i + 1))) return null;
  try {
    const p = JSON.parse(fromB64url(payload)) as { a?: unknown; s?: unknown; e?: unknown };
    if (typeof p.a !== "string" || typeof p.e !== "number" || p.e < now) return null;
    if (p.s !== "profile" && p.s !== "consent" && p.s !== "ok") return null;
    return { accountId: p.a, status: p.s, expires: p.e };
  } catch {
    return null;
  }
}

export function sessionCookieHeader(value: string): string {
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

/** Reads one cookie from a Cookie header. */
export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

/** The caller's verified session, or null. */
export async function sessionFrom(req: Request): Promise<Session | null> {
  const secret = authSecret();
  const raw = readCookie(req.headers.get("cookie"), SESSION_COOKIE);
  return secret && raw ? verifySession(raw, secret) : null;
}
