// The student's side of homework, for the selected teacher (cookie) and this device (x-vigya-student).
//   GET -> { teacherId, homework: [{id, text, createdAt}] } (not yet marked done);  POST { id } -> mark done
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { studentCode } from "@/lib/server/pilot";
import { requestTeacherId, resolveTeacher } from "@/lib/server/teachers";
import { studentHash } from "@/lib/server/teacher-stats";
import { markHomeworkDone, studentMemory } from "@/lib/server/student-memory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function who(req: Request) {
  const teacher = await resolveTeacher(requestTeacherId(req));
  const raw = studentCode(req) ?? req.headers.get("x-vigya-student")?.slice(0, 64) ?? clientIp(req);
  return { teacher, student: studentHash(teacher.id, raw) };
}

export async function GET(req: Request): Promise<Response> {
  if (!rateLimit(`homework:${clientIp(req)}`, 30, 15)) return tooManyRequests();
  const { teacher, student } = await who(req);
  const m = await studentMemory(teacher.id, student);
  return Response.json({ teacherId: teacher.id, homework: m.homework, struggles: m.struggles }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`homework:${clientIp(req)}`, 30, 15)) return tooManyRequests();
  const body = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof body.id !== "string" || !/^\d{1,20}$/.test(body.id)) return jsonError("invalid_id", 400);
  const { teacher, student } = await who(req);
  return (await markHomeworkDone(teacher.id, body.id, student)) ? Response.json({ ok: true }) : jsonError("not_found", 404);
}
