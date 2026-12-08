// The weekly batch note for parents (lib/parent-report.ts). Owner only.
// GET ?week=last|this&lang=en|hi -> { text, week, students, questions }
import { PARENT_LANGS, parentReport, type ParentLang } from "@/lib/parent-report";
import { jsonError } from "@/lib/server/http";
import { tutorSignals, weekOf } from "@/lib/server/pilot-signals";
import { homeworkDoneCounts, listHomework } from "@/lib/server/student-memory";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { eventsSince } from "@/lib/server/teacher-stats";
import { getTeacher } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await ownerOnly(req, ctx, "parent-report", 20);
  if (id instanceof Response) return id;
  try {
    const now = Date.now();
    const params = new URL(req.url).searchParams;
    const last = params.get("week") !== "this";
    const lang = (PARENT_LANGS as readonly string[]).includes(params.get("lang") ?? "") ? (params.get("lang") as ParentLang) : "en";
    const anchor = last ? now - 7 * 86_400_000 : now;
    const week = weekOf(new Date(anchor).toISOString());
    const [teacher, signals, hw, done] = await Promise.all([getTeacher(id), tutorSignals(id, last ? 2 : 1, false, now), listHomework(id), homeworkDoneCounts(id)]);
    if (!teacher) return jsonError("not_found", 404);
    const from = new Date(Date.parse(`${week}T00:00:00Z`) - 5.5 * 3600_000).toISOString();
    const events = (await eventsSince(id, from)).filter((e) => weekOf(e.at!) === week);
    const s = signals.find((x) => x.week === week);
    const r = parentReport({ teacherName: teacher.name, week, events, reviewed: s?.reviewed ?? 0, approved: s?.approved ?? 0, homework: hw.map((h) => ({ text: h.text, done: done[h.id] ?? 0 })), lang });
    return Response.json({ ...r, week }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[parent-report]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
