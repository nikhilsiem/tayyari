// The teacher's own settings: POST { answerMode?: "all" | "unsure" | "send", hintsFirst?: boolean } -> { settings }.
// Owner only. "Training wheels" for the tutor pilot (docs/PILOT.md).
import { jsonError } from "@/lib/server/http";
import { ownerOnly, teacherAccountId } from "@/lib/server/teacher-auth";
import { updateSettings } from "@/lib/server/teachers";
import { parseSettings } from "@/lib/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await ownerOnly(req, ctx, "settings", 20);
  if (id instanceof Response) return id;
  const patch = parseSettings(await req.json().catch(() => null));
  if (typeof patch === "string") return jsonError(patch, 400);
  try {
    const settings = await updateSettings(id, req.headers.get("x-edit-key"), patch, await teacherAccountId(req));
    return settings ? Response.json({ settings }) : jsonError("not_found_or_bad_key", 404);
  } catch (e) {
    console.error("[settings]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
