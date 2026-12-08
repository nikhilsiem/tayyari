// GET with "Authorization: Bearer <ADMIN_TOKEN>" -> usage per student and the latest answer reports.
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { adminSummary } from "@/lib/server/pilot";
import { dbEnabled } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function GET(req: Request): Promise<Response> {
  const token = process.env.ADMIN_TOKEN;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || !same(given, token)) return jsonError("unauthorized", 401);
  // Without a database there is no per-student usage to show; the rest of /admin (tutors, pilot numbers) still works.
  if (!dbEnabled()) return NextResponse.json({ today: [], month: [], feedback: [], db: false }, { headers: { "Cache-Control": "no-store" } });
  try {
    return NextResponse.json(await adminSummary(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[admin]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
