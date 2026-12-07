// GET /api/teachers?ids=a,b -> { teachers }: built-ins, listed teachers and the ids this device knows.
// POST /api/teachers {name, gender, tagline, subjects, style, voiceId, mouth, eyes?, portrait, notes?, consent} -> { teacher, editKey }.
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sharedRateLimit } from "@/lib/server/shared-limit";
import { createTeacher, listTeachers } from "@/lib/server/teachers";
import { parseTeacherInput, type TeacherInput } from "@/lib/teachers";
import { teacherAccountId } from "@/lib/server/teacher-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!rateLimit(`teachers:${clientIp(req)}`, 60, 30)) return tooManyRequests();
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return Response.json({ teachers: await listTeachers(ids) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request): Promise<Response> {
  // Creating is cheap but stores a photo: a few per IP per hour is plenty for a real teacher.
  if (!(await sharedRateLimit(`teachers-new:${clientIp(req)}`, 0.2, 6))) return tooManyRequests();
  if (Number(req.headers.get("content-length") ?? 0) > 1_200_000) return jsonError("body_too_large", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("invalid_json", 400);
  }
  const parsed = parseTeacherInput(body);
  if (typeof parsed === "string") return jsonError(parsed, 400);
  try {
    // Signed in as a teacher: the new teacher is also kept on their phone account.
    const out = await createTeacher(parsed as TeacherInput, await teacherAccountId(req));
    return Response.json(out, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[teachers] create", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
