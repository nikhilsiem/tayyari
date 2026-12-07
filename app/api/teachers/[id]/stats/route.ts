// GET /api/teachers/[id]/stats?days=7 (header x-edit-key) -> TeacherStats for the teacher's own dashboard.
import { teacherAccountId } from "@/lib/server/teacher-auth";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { checkEditKey } from "@/lib/server/teachers";
import { teacherStats } from "@/lib/server/teacher-stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher-stats:${clientIp(req)}`, 30, 15)) return tooManyRequests();
  try {
    if (!(await checkEditKey(id, req.headers.get("x-edit-key"), await teacherAccountId(req)))) return jsonError("not_found_or_bad_key", 404);
    const days = Number(new URL(req.url).searchParams.get("days") ?? 7);
    return Response.json(await teacherStats(id, Number.isFinite(days) ? days : 7), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[teacher-stats]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
