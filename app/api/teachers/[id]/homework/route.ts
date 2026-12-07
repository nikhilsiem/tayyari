// The teacher's homework for their batch (header x-edit-key).
//   GET  -> { homework: [{id, text, createdAt, done}] }   done = students who marked it done
//   POST { text } -> add;  DELETE ?hid=<id> -> close
import { teacherAccountId } from "@/lib/server/teacher-auth";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { checkEditKey } from "@/lib/server/teachers";
import { addHomework, closeHomework, HOMEWORK_MAX, homeworkDoneCounts, listHomework } from "@/lib/server/student-memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function owner(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<string | Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`teacher-homework:${clientIp(req)}`, 30, 15)) return tooManyRequests();
  if (!(await checkEditKey(id, req.headers.get("x-edit-key"), await teacherAccountId(req)))) return jsonError("not_found_or_bad_key", 404);
  return id;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await owner(req, ctx);
  if (id instanceof Response) return id;
  try {
    const [hw, done] = await Promise.all([listHomework(id), homeworkDoneCounts(id)]);
    return Response.json({ homework: hw.map((h) => ({ ...h, done: done[h.id] ?? 0 })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[homework]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await owner(req, ctx);
  if (id instanceof Response) return id;
  const body = (await req.json().catch(() => ({}))) as { text?: unknown };
  if (typeof body.text !== "string" || body.text.trim().length < 3) return jsonError("invalid_text", 400);
  if (body.text.length > HOMEWORK_MAX) return jsonError("text_too_long", 400);
  try {
    return Response.json({ homework: await addHomework(id, body.text) });
  } catch (e) {
    console.error("[homework]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await owner(req, ctx);
  if (id instanceof Response) return id;
  const hid = new URL(req.url).searchParams.get("hid") ?? "";
  if (!/^\d{1,20}$/.test(hid)) return jsonError("invalid_id", 400);
  await closeHomework(id, hid);
  return Response.json({ ok: true });
}
