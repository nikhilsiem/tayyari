// POST { rating: -1|1, reason?, question?, answer?, messageId?, language?, mode?, teacherId? } -> stored for the owner (/admin)
// and, for a report on a created teacher's answer, for that teacher's dashboard (lib/server/teacher-flags.ts).
import { rawStudentId } from "@/lib/server/student-id";
import { NextResponse } from "next/server";
import { DEFAULT_TEACHER_ID } from "@/lib/teachers";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { parseFeedback, saveFeedback, studentCode } from "@/lib/server/pilot";
import { addTeacherFlag } from "@/lib/server/teacher-flags";
import { cardsForAnswer } from "@/lib/server/teacher-inbox";
import { bumpMisses } from "@/lib/server/teacher-knowledge";
import { studentHash } from "@/lib/server/teacher-stats";
import { getTeacher, requestTeacherId } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`fb:${clientIp(req)}`, 30, 10)) return tooManyRequests();
  const body = await req.json().catch(() => null);
  const f = parseFeedback(body);
  if (!f) return jsonError("invalid_feedback", 400);
  const code = studentCode(req);
  try {
    await saveFeedback(code, f);
    const tid = requestTeacherId(req, (body as { teacherId?: unknown } | null)?.teacherId);
    const target = f.rating === -1 && tid && tid !== DEFAULT_TEACHER_ID ? await getTeacher(tid) : null;
    if (target && !target.house) {
      // Same anonymous student id as the chat route uses for the dashboard, so the teacher can match it to the student.
      const raw = await rawStudentId(req);
      const student = studentHash(target.id, raw);
      // The cards behind the reported answer count against them (the teacher's "Led to a wrong answer" list).
      await bumpMisses(target.id, await cardsForAnswer(target.id, student, f.question ?? "").catch(() => [])).catch(() => undefined);
      await addTeacherFlag(target.id, {
        student,
        reason: f.reason ?? "",
        question: f.question ?? "",
        answer: f.answer ?? "",
        language: f.language ?? "",
      });
    }
  } catch (e) {
    console.error("[feedback]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
  return NextResponse.json({ ok: true });
}
