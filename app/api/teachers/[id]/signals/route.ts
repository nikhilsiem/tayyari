// The tutor's own weekly numbers: active students, questions, accuracy of the answers they reviewed, reports, held
// answers and how fast they answered (lib/server/pilot-signals.ts). Owner only. GET ?weeks=4 -> { weeks }
import { jsonError } from "@/lib/server/http";
import { tutorSignals } from "@/lib/server/pilot-signals";
import { ownerOnly } from "@/lib/server/teacher-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await ownerOnly(req, ctx, "signals", 30);
  if (id instanceof Response) return id;
  const weeks = Math.min(12, Math.max(1, Math.round(Number(new URL(req.url).searchParams.get("weeks")) || 4)));
  try {
    return Response.json({ weeks: await tutorSignals(id, weeks) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[signals]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
