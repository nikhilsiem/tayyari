// Server side of the Simli hosted avatar. SIMLI_API_KEY and SIMLI_FACE_ID are read here only and never
// sent to the browser: the browser gets a short-lived session token (README of simli-client 3.2.0:
// POST https://api.simli.ai/compose/token with header x-simli-api-key, body = session config).
// We call that endpoint directly instead of importing the SDK's generateSimliSessionToken, which
// would pull the browser-only SDK (livekit-client) into the server bundle; the request is the same.

export const SIMLI_API = "https://api.simli.ai";
/** Hard ceiling for one session even if the student has more minutes: a stuck tab cannot burn the budget. */
export const MAX_SESSION_SEC = 600;
/** Simli ends the session itself after this long with no audio sent (a second safety net behind the client's 20 s). */
export const MAX_IDLE_SEC = 45;

export function simliConfigured(): boolean {
  return !!process.env.SIMLI_API_KEY?.trim() && !!process.env.SIMLI_FACE_ID?.trim();
}

export class SimliTokenError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Mint a session token. `remainingSec` bounds the session length so the cap holds even if the client never reports usage. */
export async function mintSimliToken(remainingSec: number, fetchImpl: typeof fetch = fetch): Promise<{ sessionToken: string; maxSessionSec: number }> {
  const apiKey = process.env.SIMLI_API_KEY?.trim();
  const faceId = process.env.SIMLI_FACE_ID?.trim();
  if (!apiKey || !faceId) throw new SimliTokenError(503, "not_configured");
  const maxSessionSec = Math.max(15, Math.min(MAX_SESSION_SEC, Math.floor(remainingSec)));
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetchImpl(`${SIMLI_API}/compose/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-simli-api-key": apiKey },
      body: JSON.stringify({ faceId, handleSilence: true, maxSessionLength: maxSessionSec, maxIdleTime: MAX_IDLE_SEC }),
      signal: ctl.signal,
    });
    if (!res.ok) {
      // The body can name the problem (invalid face id, no minutes, billing); log it, never the key.
      const body = (await res.text().catch(() => "")).slice(0, 200);
      console.warn(`[simli] token request failed: HTTP ${res.status} ${body}`);
      throw new SimliTokenError(502, "token_failed");
    }
    const json = (await res.json()) as { session_token?: string };
    if (!json.session_token) throw new SimliTokenError(502, "token_failed");
    return { sessionToken: json.session_token, maxSessionSec };
  } catch (e) {
    if (e instanceof SimliTokenError) throw e;
    throw new SimliTokenError(502, "token_failed");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The student id the cap is counted against. With PILOT_MODE=1 the middleware sets x-pilot-student from the
 * signed pilot cookie (trusted). Otherwise the client's opaque x-vigya-student header (spoofable: dev only),
 * else the caller's IP.
 */
export function simliStudentId(req: Request, ip: string): string {
  if (process.env.PILOT_MODE === "1") {
    const code = req.headers.get("x-pilot-student")?.slice(0, 64).trim();
    if (code) return `p:${code}`;
  }
  const h = req.headers.get("x-vigya-student")?.slice(0, 64).trim();
  return h ? `s:${h}` : `ip:${ip}`;
}
