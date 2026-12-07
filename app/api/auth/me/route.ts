// GET -> the signed-in account and its status (refreshes the cookie when consent was given or withdrawn).
// PATCH { name, role, birthYear, adultConfirmed? } -> completes the profile.
// DELETE -> erases the account and the student's questions on teachers' dashboards.
import { jsonError } from "@/lib/server/http";
import { clearSessionCookieHeader, sessionFrom } from "@/lib/session-token";
import { accountState, deleteAccount, parseProfile, updateProfile } from "@/lib/server/accounts";
import { publicAccount, withSession } from "@/lib/server/auth-http";
import { accountsRequired } from "@/lib/server/student-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const s = await sessionFrom(req);
  if (!s) return Response.json({ signedIn: false, required: accountsRequired() }, { headers: { "Cache-Control": "no-store" } });
  try {
    const st = await accountState(s.accountId, true);
    if (!st) return signedOut();
    const body = { signedIn: true, required: accountsRequired(), ...publicAccount(st.account, st.consent, st.status) };
    return st.status === s.status ? Response.json(body, { headers: { "Cache-Control": "no-store" } }) : withSession(body, s.accountId, st.status);
  } catch (e) {
    console.error("[auth/me]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function PATCH(req: Request): Promise<Response> {
  const s = await sessionFrom(req);
  if (!s) return jsonError("login_required", 401);
  const p = parseProfile(await req.json().catch(() => null));
  if (typeof p === "string") return jsonError(p, 400);
  try {
    const a = await updateProfile(s.accountId, p);
    if (!a) return signedOut();
    const st = (await accountState(a.id, true))!;
    return withSession({ signedIn: true, ...publicAccount(st.account, st.consent, st.status) }, a.id, st.status);
  } catch (e) {
    console.error("[auth/me PATCH]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function DELETE(req: Request): Promise<Response> {
  const s = await sessionFrom(req);
  if (!s) return jsonError("login_required", 401);
  try {
    await deleteAccount(s.accountId);
  } catch (e) {
    console.error("[auth/me DELETE]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
  return signedOut({ deleted: true });
}

function signedOut(extra: Record<string, unknown> = {}): Response {
  const res = Response.json({ signedIn: false, ...extra }, { headers: { "Cache-Control": "no-store" } });
  res.headers.append("Set-Cookie", clearSessionCookieHeader());
  return res;
}
