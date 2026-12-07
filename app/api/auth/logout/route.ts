// POST -> clears the session cookie.
import { clearSessionCookieHeader } from "@/lib/session-token";

export const runtime = "nodejs";

export async function POST(): Promise<Response> {
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", clearSessionCookieHeader());
  return res;
}
