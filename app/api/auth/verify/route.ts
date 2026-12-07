// POST { phone, code } -> signs in (creating the account on first use) and sets the session cookie.
import { clientIp, jsonError, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { normalizePhone } from "@/lib/server/phone";
import { verifyOtp } from "@/lib/server/otp";
import { accountState, findOrCreateAccount } from "@/lib/server/accounts";
import { publicAccount, withSession } from "@/lib/server/auth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!(await sharedRateLimit(`otp-verify:${clientIp(req)}`, 10, 10))) return tooManyRequests();
  const body = (await req.json().catch(() => null)) as { phone?: unknown; code?: unknown } | null;
  const phone = normalizePhone(body?.phone);
  if (!phone) return jsonError("invalid_phone", 400);
  try {
    const v = await verifyOtp(phone, "login", body?.code);
    if (v !== "ok") return jsonError(`otp_${v}`, 401);
    const account = await findOrCreateAccount(phone);
    const st = (await accountState(account.id, true))!;
    return withSession(publicAccount(st.account, st.consent, st.status), account.id, st.status);
  } catch (e) {
    console.error("[auth/verify]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
