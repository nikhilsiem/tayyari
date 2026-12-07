// The teacher's review queue (header x-edit-key): answers their students reported.
//   GET -> { flags: TeacherFlag[] }    POST { id } -> mark reviewed
import { teacherAccountId } from "@/lib/server/teacher-auth";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { checkEditKey } from "@/lib/server/teachers";
import { listTeacherFlags, reviewTeacherFlag } from "@/lib/server/teacher-flags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function owner(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<string | Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher-flags:${clientIp(req)}`, 30, 15)) return tooManyRequests();
  if (!(await checkEditKey(id, req.headers.get("x-edit-key"), await teacherAccountId(req)))) return jsonError("not_found_or_bad_key", 404);
  return id;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await owner(req, ctx);
  if (id instanceof Response) return id;
  try {
    return Response.json({ flags: await listTeacherFlags(id) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[flags]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await owner(req, ctx);
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof b?.id !== "string") return jsonError("missing_id", 400);
  try {
    await reviewTeacherFlag(id, b.id);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[flags]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
