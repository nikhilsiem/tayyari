// GET /api/teachers/[id] -> { teacher } (public profile). With header x-edit-key: { teacher } including notes (owner view).
// The owning teacher account (session cookie) works in place of the key: send x-edit-key: account.
// PATCH (x-edit-key) partial update. DELETE (x-edit-key).
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { deleteTeacher, getTeacher, ownerTeacher, updateTeacher } from "@/lib/server/teachers";
import { parseTeacherInput } from "@/lib/teachers";
import { teacherAccountId } from "@/lib/server/teacher-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const noStore = { "Cache-Control": "no-store" };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher:${clientIp(req)}`, 120, 60)) return tooManyRequests();
  const key = req.headers.get("x-edit-key");
  // Owner view with the edit key, or for the teacher account that owns it (asked for with x-edit-key: account).
  const account = key ? await teacherAccountId(req) : null;
  const t = key ? await ownerTeacher(id, key, account).catch(() => null) : await getTeacher(id);
  if (!t) return jsonError(key ? "not_found_or_bad_key" : "not_found", 404);
  return Response.json({ teacher: t }, { headers: noStore });
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher-edit:${clientIp(req)}`, 10, 10)) return tooManyRequests();
  if (Number(req.headers.get("content-length") ?? 0) > 1_200_000) return jsonError("body_too_large", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("invalid_json", 400);
  }
  const patch = parseTeacherInput(body, true);
  if (typeof patch === "string") return jsonError(patch, 400);
  try {
    const t = await updateTeacher(id, req.headers.get("x-edit-key"), patch, await teacherAccountId(req));
    return t ? Response.json({ teacher: t }, { headers: noStore }) : jsonError("not_found_or_bad_key", 404);
  } catch (e) {
    console.error("[teachers] update", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function DELETE(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher-edit:${clientIp(req)}`, 10, 10)) return tooManyRequests();
  try {
    return (await deleteTeacher(id, req.headers.get("x-edit-key"), await teacherAccountId(req))) ? new Response(null, { status: 204 }) : jsonError("not_found_or_bad_key", 404);
  } catch (e) {
    console.error("[teachers] delete", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
