// POST { role, exam, language, contact, city?, price, pain?, src?, ref?, consent: true } -> { ok, refCode }
// POST { action: "preorder_click", refCode } -> records that this signup opened the pre-order page.
import { NextResponse } from "next/server";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { cleanTag, joinWaitlist, markPreorderClick, parseWaitlist } from "@/lib/server/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`wl:${clientIp(req)}`, 6, 6)) return tooManyRequests();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    if (body?.action === "preorder_click") {
      const ref = cleanTag(body.refCode, 12)?.toUpperCase();
      if (ref) await markPreorderClick(ref);
      return NextResponse.json({ ok: true });
    }
    const w = parseWaitlist(body);
    if (!w) return jsonError("invalid_signup", 400);
    return NextResponse.json({ ok: true, ...(await joinWaitlist(w)) });
  } catch (e) {
    console.error("[waitlist]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
