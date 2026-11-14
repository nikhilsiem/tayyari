// Pilot gate: when PILOT_MODE=1, the routes that cost money (chat, speech, avatar, feedback) need a
// valid pilot cookie (see /api/pilot/join). Only the signature is checked here; per-student limits
// and the active flag are checked in the chat route against the database.
import { NextResponse, type NextRequest } from "next/server";
import { PILOT_COOKIE, verifyPilotCookie } from "@/lib/pilot-token";
import { TEACHER_COOKIE } from "@/lib/teachers/cookie-name";

export const config = {
  matcher: ["/api/chat", "/api/stt", "/api/tts", "/api/tts/:path*", "/api/simli/:path*", "/api/feedback", "/api/voice-token", "/api/avatar-frame"],
};

export async function middleware(req: NextRequest) {
  if (process.env.PILOT_MODE !== "1") return NextResponse.next();
  const secret = process.env.PILOT_SECRET;
  if (!secret) return NextResponse.json({ error: "pilot_misconfigured" }, { status: 503 });
  const raw = req.cookies.get(PILOT_COOKIE)?.value;
  const code = raw ? await verifyPilotCookie(raw, secret) : null;
  if (!code) {
    // A signed-in teacher may preview their own avatar in the portal (the chat route checks which teacher).
    const t = req.cookies.get(TEACHER_COOKIE)?.value;
    if ((req.nextUrl.pathname === "/api/chat" || req.nextUrl.pathname === "/api/tts/stream") && t && (await verifyPilotCookie(t, secret))) {
      const h = new Headers(req.headers);
      h.delete("x-pilot-student");
      return NextResponse.next({ request: { headers: h } });
    }
    return NextResponse.json({ error: "pilot_required" }, { status: 401 });
  }
  // Overwrite any client-supplied value: routes trust this header only because the middleware set it.
  const headers = new Headers(req.headers);
  headers.set("x-pilot-student", code);
  return NextResponse.next({ request: { headers } });
}
