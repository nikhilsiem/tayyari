// "Ask <teacher>": a student sends a question to the real teacher (their twin's inbox). The student stays anonymous
// (the per-teacher hash); the reply comes back through /api/teachers/[id]/replies.
//   POST { question, answer? } -> { ok }
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { rawStudentId } from "@/lib/server/student-id";
import { addThread } from "@/lib/server/teacher-inbox";
import { studentHash } from "@/lib/server/teacher-stats";
import { batchAllowed, getTeacher } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  if (!rateLimit(`ask:${clientIp(req)}`, 4, 6)) return tooManyRequests();
  const t = await getTeacher(id).catch(() => null);
  if (!t || t.builtin || t.house) return jsonError("not_found", 404);
  if (t.batchOnly && !(await batchAllowed(req, id))) return jsonError("batch_only", 403, { teacher: id });
  const b = (await req.json().catch(() => null)) as { question?: unknown; answer?: unknown; language?: unknown } | null;
  const question = typeof b?.question === "string" ? b.question.trim() : "";
  if (question.length < 3) return jsonError("empty_question", 400);
  try {
    const student = studentHash(id, await rawStudentId(req));
    await addThread(id, {
      kind: "ask",
      student,
      question,
      answer: typeof b?.answer === "string" ? b.answer : "",
      language: typeof b?.language === "string" ? b.language : "",
    });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[ask]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
