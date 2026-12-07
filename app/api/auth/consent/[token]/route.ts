// The parent's side of consent, opened from the link the student sent them.
// GET -> the child's first name, the masked parent phone, the decision so far and the notice version.
// POST { action: "send" } -> a code to the parent's phone (proves they hold it).
// POST { action: "grant" | "revoke", code } -> records the decision.
import { clientIp, jsonError, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { maskPhone } from "@/lib/server/phone";
import { sendOtp, verifyOtp } from "@/lib/server/otp";
import { CONSENT_NOTICE_VERSION, decideConsent, getAccount, getConsent } from "@/lib/server/accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, ctx: Ctx): Promise<Response> {
  const { token } = await ctx.params;
  try {
    const c = await getConsent(token);
    const child = c ? await getAccount(c.studentId) : null;
    if (!c || !child) return jsonError("not_found", 404);
    return Response.json(
      { child: child.name.split(" ")[0], parentPhone: maskPhone(c.parentPhone), status: c.status, decidedAt: c.decidedAt, noticeVersion: CONSENT_NOTICE_VERSION },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("[consent GET]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  if (!(await sharedRateLimit(`consent:${clientIp(req)}`, 10, 10))) return tooManyRequests();
  const { token } = await ctx.params;
  const body = (await req.json().catch(() => null)) as { action?: unknown; code?: unknown } | null;
  try {
    const c = await getConsent(token);
    if (!c || !(await getAccount(c.studentId))) return jsonError("not_found", 404);
    if (body?.action === "send") {
      const r = await sendOtp(c.parentPhone, "parent");
      if (!r.ok) return jsonError(r.error, r.error === "otp_unavailable" || r.error === "otp_send_failed" ? 503 : 429, { retryAfter: r.retryAfter });
      return Response.json({ ok: true, ...(r.devCode ? { devCode: r.devCode } : {}) });
    }
    if (body?.action !== "grant" && body?.action !== "revoke") return jsonError("invalid_action", 400);
    const v = await verifyOtp(c.parentPhone, "parent", body.code);
    if (v !== "ok") return jsonError(`otp_${v}`, 401);
    const d = await decideConsent(token, body.action === "grant" ? "granted" : "revoked", clientIp(req), req.headers.get("user-agent") ?? "");
    return Response.json({ ok: true, status: d?.status, decidedAt: d?.decidedAt });
  } catch (e) {
    console.error("[consent POST]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
