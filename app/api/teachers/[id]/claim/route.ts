// POST (x-edit-key) -> keeps this teacher on the signed-in teacher account, so it can be managed from any device.
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { claimTeacher } from "@/lib/server/teachers";
import { teacherAccountId } from "@/lib/server/teacher-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!rateLimit(`teacher-claim:${clientIp(req)}`, 10, 10)) return tooManyRequests();
  const { id } = await ctx.params;
  const account = await teacherAccountId(req);
  if (!account) return jsonError("teacher_login_required", 401);
  try {
    const r = await claimTeacher(id, req.headers.get("x-edit-key"), account);
    if (r === "ok") return Response.json({ ok: true });
    return jsonError(r === "taken" ? "owned_by_another_account" : "not_found_or_bad_key", r === "taken" ? 409 : 404);
  } catch (e) {
    console.error("[teachers] claim", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
