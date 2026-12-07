// The signed-in phone account, when it is a teacher account in good standing: lets a teacher manage their
// teachers from any device without the private link. Database blips give null (the edit key still works).
import { sessionFrom } from "../session-token";
import { accountState } from "./accounts";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "./http";
import { checkEditKey } from "./teachers";

export async function teacherAccountId(req: Request): Promise<string | null> {
  const s = await sessionFrom(req);
  if (!s || s.status !== "ok") return null;
  try {
    const st = await accountState(s.accountId);
    return st && st.status === "ok" && st.account.role === "teacher" ? st.account.id : null;
  } catch (e) {
    console.error("[teacher-auth]", (e as Error).message);
    return null;
  }
}

/**
 * For a teacher's private routes: the teacher id when the request may manage it (header x-edit-key, or the signed-in
 * teacher account that owns it), otherwise a 404/429 Response to return as is.
 */
export async function ownerOnly(req: Request, ctx: { params: Promise<{ id: string }> }, bucket: string, perMin = 30): Promise<string | Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`${bucket}:${clientIp(req)}`, perMin, 15)) return tooManyRequests();
  if (!(await checkEditKey(id, req.headers.get("x-edit-key"), await teacherAccountId(req)))) return jsonError("not_found_or_bad_key", 404);
  return id;
}
