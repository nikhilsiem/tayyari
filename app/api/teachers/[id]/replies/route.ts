// The real teacher's replies and corrections to this student's questions (lib/server/teacher-inbox.ts).
//   GET [?unseen=1] -> { replies }     POST { id } -> mark seen
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { rawStudentId } from "@/lib/server/student-id";
import { markSeen, studentReplies } from "@/lib/server/teacher-inbox";
import { studentHash } from "@/lib/server/teacher-stats";
import { isTeacherId } from "@/lib/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!isTeacherId(id)) return jsonError("not_found", 404);
  if (!rateLimit(`replies:${clientIp(req)}`, 20, 10)) return tooManyRequests();
  try {
    const unseen = new URL(req.url).searchParams.get("unseen") === "1";
    return Response.json({ replies: await studentReplies(id, studentHash(id, await rawStudentId(req)), unseen) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[replies]", (e as Error).message);
    return Response.json({ replies: [] });
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!isTeacherId(id)) return jsonError("not_found", 404);
  if (!rateLimit(`replies:${clientIp(req)}`, 20, 10)) return tooManyRequests();
  const b = (await req.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof b?.id !== "string") return jsonError("missing_id", 400);
  await markSeen(id, studentHash(id, await rawStudentId(req)), b.id).catch(() => undefined);
  return Response.json({ ok: true });
}
