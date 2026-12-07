// Gates for the routes that cost money. Pilot gate: when PILOT_MODE=1, the routes that cost money (chat, speech, avatar, feedback) need a
// valid pilot cookie (see /api/pilot/join). Only the signature is checked here; per-student limits
// and the active flag are checked in the chat route against the database.
import { NextResponse, type NextRequest } from "next/server";
import { PILOT_COOKIE, verifyPilotCookie } from "@/lib/pilot-token";
import { authSecret, SESSION_COOKIE, verifySession } from "@/lib/session-token";

export const config = {
  matcher: ["/api/chat", "/api/stt", "/api/tts", "/api/tts/:path*", "/api/simli/:path*", "/api/feedback", "/api/voice-token", "/api/avatar-frame"],
};

export async function middleware(req: NextRequest) {
  // Accounts: with ACCOUNTS_REQUIRED=1, a signed-in phone account whose status is "ok" (profile done, and a
  // parent's consent for a student under 18). The routes re-check consent against the database.
  if (process.env.ACCOUNTS_REQUIRED === "1") {
    const secret = authSecret();
    if (!secret) return NextResponse.json({ error: "auth_misconfigured" }, { status: 503 });
    const raw = req.cookies.get(SESSION_COOKIE)?.value;
    const s = raw ? await verifySession(raw, secret) : null;
    if (!s) return NextResponse.json({ error: "login_required" }, { status: 401 });
    if (s.status !== "ok") return NextResponse.json({ error: s.status === "consent" ? "consent_required" : "profile_required" }, { status: 403 });
  }
  if (process.env.PILOT_MODE !== "1") return NextResponse.next();
  const secret = process.env.PILOT_SECRET;
  if (!secret) return NextResponse.json({ error: "pilot_misconfigured" }, { status: 503 });
  const raw = req.cookies.get(PILOT_COOKIE)?.value;
  const code = raw ? await verifyPilotCookie(raw, secret) : null;
  if (!code) return NextResponse.json({ error: "pilot_required" }, { status: 401 });
  // Overwrite any client-supplied value: routes trust this header only because the middleware set it.
  const headers = new Headers(req.headers);
  headers.set("x-pilot-student", code);
  return NextResponse.next({ request: { headers } });
}
