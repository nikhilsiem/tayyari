import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/server/db";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { teacherCookieHeader } from "@/lib/teachers/auth";
import { teacherByInvite } from "@/lib/teachers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST {token} -> sets the teacher cookie. The invite token comes from the admin's invite link. */
export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`teach-join:${clientIp(req)}`, 10, 5)) return tooManyRequests();
  if (!dbEnabled()) return jsonError("no_database", 503);
  const b = (await req.json().catch(() => null)) as { token?: unknown } | null;
  const t = typeof b?.token === "string" ? await teacherByInvite(b.token.trim()) : null;
  if (!t) return jsonError("invalid_invite", 401);
  const cookie = await teacherCookieHeader(t.id);
  if (!cookie) return jsonError("misconfigured", 503);
  const res = NextResponse.json({ name: t.name, status: t.status });
  res.headers.append("Set-Cookie", cookie);
  return res;
}
