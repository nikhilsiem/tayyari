// Signed pilot cookie: "<access code>.<HMAC-SHA256 of the code>". WebCrypto only, so the same
// code runs in the Edge middleware and in Node route handlers.
export const PILOT_COOKIE = "vg_pilot";
export const PILOT_COOKIE_MAX_AGE = 60 * 60 * 24 * 120; // 120 days

const enc = new TextEncoder();

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  let bin = "";
  for (const b of sig) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Codes are upper-case letters, digits and hyphens only. */
export function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const c = raw.trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-Z0-9-]{4,24}$/.test(c) ? c : null;
}

export async function signPilotCookie(code: string, secret: string): Promise<string> {
  return `${code}.${await hmac(secret, code)}`;
}

/** Returns the access code when the cookie value carries a valid signature, else null. */
export async function verifyPilotCookie(value: string, secret: string): Promise<string | null> {
  const i = value.lastIndexOf(".");
  if (i < 1) return null;
  const code = value.slice(0, i);
  if (!normalizeCode(code)) return null;
  return safeEqual(await hmac(secret, code), value.slice(i + 1)) ? code : null;
}

export function pilotCookieHeader(value: string): string {
  return `${PILOT_COOKIE}=${value}; Path=/; Max-Age=${PILOT_COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

/** Reads one cookie from a Cookie header. */
export function cookieValue(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
