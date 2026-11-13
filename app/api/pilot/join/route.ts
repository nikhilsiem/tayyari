// POST { code } -> sets the signed pilot cookie when the access code belongs to an active student.
import { NextResponse } from "next/server";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { joinWithCode, pilotOn } from "@/lib/server/pilot";
import { normalizeCode, pilotCookieHeader, signPilotCookie } from "@/lib/pilot-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!pilotOn()) return NextResponse.json({ ok: true, pilot: false, name: "" });
  if (!rateLimit(`join:${clientIp(req)}`, 10, 5)) return tooManyRequests();
  const secret = process.env.PILOT_SECRET;
  if (!secret) return jsonError("pilot_misconfigured", 503);
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const code = normalizeCode(body?.code);
  if (!code) return jsonError("invalid_code", 400);
  let student: { name: string } | null;
  try {
    student = await joinWithCode(code);
  } catch (e) {
    console.error("[pilot/join]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
  if (!student) return jsonError("invalid_code", 401);
  const res = NextResponse.json({ ok: true, pilot: true, name: student.name });
  res.headers.append("Set-Cookie", pilotCookieHeader(await signPilotCookie(code, secret)));
  return res;
}
