// The tutor pilot's go/kill sheet (docs/PILOT.md). Owner only (Authorization: Bearer ADMIN_TOKEN).
//   GET ?weeks=6            -> { month: { from, to, cost: CostRow[] }, rates, tutors: [{ teacher, plan, weeks }] }
//   GET ?weeks=6&format=csv -> one CSV row per tutor per week (signals + cost), for the Monday review sheet
import { isAdmin } from "@/lib/server/admin-auth";
import { costRates, costReport, monthRange } from "@/lib/server/cost-meter";
import { jsonError } from "@/lib/server/http";
import { signalsCsv, tutorSignals } from "@/lib/server/pilot-signals";
import { eventsSince } from "@/lib/server/teacher-stats";
import { allTeachersForAdmin } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request): Promise<Response> {
  if (!isAdmin(req)) return jsonError("unauthorized", 401);
  const url = new URL(req.url);
  const weeks = Math.min(12, Math.max(1, Math.round(Number(url.searchParams.get("weeks")) || 6)));
  try {
    const { from, to } = monthRange();
    const teachers = (await allTeachersForAdmin()).slice(0, 100);
    const tutors = await Promise.all(
      teachers.map(async (t) => {
        const since = t.createdAt ?? new Date(0).toISOString();
        const first = (await eventsSince(t.id, since, 1).catch(() => []))[0];
        return {
          teacher: { id: t.id, name: t.name, createdAt: t.createdAt, plan: t.planInfo.plan, trialEndsAt: t.planInfo.trialEndsAt, price: t.planInfo.price, paidUntil: t.planInfo.paidUntil, firstQuestionAt: first?.at ?? null },
          settings: { answerMode: t.answerMode ?? "send", hintsFirst: !!t.hintsFirst, photo: !t.noPortrait },
          weeks: await tutorSignals(t.id, weeks, true),
        };
      }),
    );
    if (url.searchParams.get("format") === "csv")
      return new Response(signalsCsv(tutors), {
        headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="brightor-pilot-${to}.csv"`, "Cache-Control": "no-store" },
      });
    return Response.json({ month: { from, to, cost: await costReport(from, to) }, rates: costRates(), tutors }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[admin/pilot]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
