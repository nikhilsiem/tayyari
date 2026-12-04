// Owner only (Authorization: Bearer ADMIN_TOKEN).
// GET -> { teachers: [...every created teacher, with listed flag and questions in the last 7 days] }
// POST {id, listed} -> show or hide a teacher in the public list.
import { isAdmin } from "@/lib/server/admin-auth";
import { jsonError } from "@/lib/server/http";
import { allTeachersForAdmin, setListed } from "@/lib/server/teachers";
import { questionsByTeacher } from "@/lib/server/teacher-stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!isAdmin(req)) return jsonError("unauthorized", 401);
  try {
    const [teachers, counts] = await Promise.all([allTeachersForAdmin(), questionsByTeacher()]);
    return Response.json({ teachers: teachers.map((t) => ({ ...t, questions7d: counts[t.id] ?? 0 })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[admin/teachers]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!isAdmin(req)) return jsonError("unauthorized", 401);
  const b = (await req.json().catch(() => null)) as { id?: unknown; listed?: unknown } | null;
  if (!b || typeof b.id !== "string" || typeof b.listed !== "boolean") return jsonError("invalid_body", 400);
  return (await setListed(b.id, b.listed)) ? Response.json({ ok: true }) : jsonError("not_found", 404);
}
