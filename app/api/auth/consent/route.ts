// POST { parentPhone } -> a student under 18 asks a parent for consent; returns the link to send them.
import { clientIp, jsonError, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { normalizePhone } from "@/lib/server/phone";
import { sessionFrom } from "@/lib/session-token";
import { accountState, isMinor, requestConsent } from "@/lib/server/accounts";
import { publicAccount } from "@/lib/server/auth-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!(await sharedRateLimit(`consent-req:${clientIp(req)}`, 5, 5))) return tooManyRequests();
  const s = await sessionFrom(req);
  if (!s) return jsonError("login_required", 401);
  const body = (await req.json().catch(() => null)) as { parentPhone?: unknown } | null;
  const parentPhone = normalizePhone(body?.parentPhone);
  if (!parentPhone) return jsonError("invalid_phone", 400);
  try {
    const st = await accountState(s.accountId, true);
    if (!st) return jsonError("login_required", 401);
    const a = st.account;
    if (a.role !== "student" || !isMinor(a)) return jsonError("consent_not_needed", 400);
    if (st.consent?.status === "granted") return jsonError("consent_already_given", 409);
    if (parentPhone === a.phone) return jsonError("parent_phone_same", 400);
    const c = await requestConsent(a, parentPhone);
    return Response.json(publicAccount(a, c, "consent"), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[auth/consent]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
