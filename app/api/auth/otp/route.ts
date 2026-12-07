// POST { phone, purpose?: "login" } -> sends a 6-digit login code by SMS.
import { clientIp, jsonError, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { normalizePhone } from "@/lib/server/phone";
import { sendOtp } from "@/lib/server/otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!(await sharedRateLimit(`otp:${clientIp(req)}`, 5, 5))) return tooManyRequests();
  const body = (await req.json().catch(() => null)) as { phone?: unknown } | null;
  const phone = normalizePhone(body?.phone);
  if (!phone) return jsonError("invalid_phone", 400);
  try {
    const r = await sendOtp(phone, "login");
    if (!r.ok) return jsonError(r.error, r.error === "otp_unavailable" || r.error === "otp_send_failed" ? 503 : 429, { retryAfter: r.retryAfter });
    return Response.json({ ok: true, ...(r.devCode ? { devCode: r.devCode } : {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[auth/otp]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
