// GET -> who is signed in and how many answers are left today (lets the app redirect to /join).
import { NextResponse } from "next/server";
import { getStudent, pilotOn } from "@/lib/server/pilot";
import { PILOT_COOKIE, cookieValue, verifyPilotCookie } from "@/lib/pilot-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!pilotOn()) return NextResponse.json({ pilot: false, ok: true });
  const secret = process.env.PILOT_SECRET;
  const raw = cookieValue(req.headers.get("cookie"), PILOT_COOKIE);
  const code = secret && raw ? await verifyPilotCookie(raw, secret) : null;
  if (!code) return NextResponse.json({ pilot: true, ok: false });
  try {
    const s = await getStudent(code);
    if (!s || !s.active) return NextResponse.json({ pilot: true, ok: false });
    return NextResponse.json({ pilot: true, ok: true, name: s.name, usedToday: s.usedToday, dailyCap: s.dailyCap });
  } catch {
    return NextResponse.json({ pilot: true, ok: true, name: "" }); // database blip: let them in
  }
}
