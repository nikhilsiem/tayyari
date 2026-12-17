// GET with "Authorization: Bearer <ADMIN_TOKEN>" -> usage per student, the latest answer reports and the beta waitlist.
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { adminSummary } from "@/lib/server/pilot";
import { dbEnabled } from "@/lib/server/db";
import { waitlistSummary } from "@/lib/server/waitlist";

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
  if (!dbEnabled()) return jsonError("no_database", 503);
  try {
    const waitlist = await waitlistSummary().catch((e: Error) => (console.error("[admin] waitlist", e.message), null));
    return NextResponse.json({ ...(await adminSummary()), waitlist }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[admin]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
