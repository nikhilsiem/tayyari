// Owner only (Authorization: Bearer ADMIN_TOKEN).
// GET -> { teachers: [...every created teacher, with listed flag and questions in the last 7 days] }
// POST {id, listed} -> show or hide a teacher in the public list.
// POST {id, plan?, trialEndsAt?, price?, paidUntil?} -> record a tutor's plan (docs/PILOT.md). Payment is collected by
// UPI by hand; this only records it.
import { isAdmin } from "@/lib/server/admin-auth";
import { jsonError } from "@/lib/server/http";
import { allTeachersForAdmin, setListed, setPlan } from "@/lib/server/teachers";
import { PLANS, type Plan, type TeacherPlan } from "@/lib/teachers";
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
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b.id !== "string") return jsonError("invalid_body", 400);
  if ("plan" in b || "trialEndsAt" in b || "price" in b || "paidUntil" in b) {
    const patch: Partial<TeacherPlan> = {};
    const date = (v: unknown) => (v === null ? null : typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : undefined);
    if ("plan" in b) {
      if (b.plan !== null && !PLANS.includes(b.plan as Plan)) return jsonError("invalid_plan", 400);
      patch.plan = b.plan as Plan | null;
    }
    for (const k of ["trialEndsAt", "paidUntil"] as const) {
      if (!(k in b)) continue;
      const d = date(b[k]);
      if (d === undefined) return jsonError(`invalid_${k}`, 400);
      patch[k] = d;
    }
    if ("price" in b) {
      if (b.price !== null && !(Number.isInteger(b.price) && (b.price as number) >= 0 && (b.price as number) <= 100_000)) return jsonError("invalid_price", 400);
      patch.price = b.price as number | null;
    }
    const plan = await setPlan(b.id, patch);
    return plan ? Response.json({ plan }) : jsonError("not_found", 404);
  }
  if (typeof b.listed !== "boolean") return jsonError("invalid_body", 400);
  return (await setListed(b.id, b.listed)) ? Response.json({ ok: true }) : jsonError("not_found", 404);
}
