// GET -> { teachers } managed by the signed-in teacher account (empty when not signed in as a teacher).
import { teachersOwnedBy } from "@/lib/server/teachers";
import { teacherAccountId } from "@/lib/server/teacher-auth";
import { jsonError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const account = await teacherAccountId(req);
  if (!account) return Response.json({ teachers: [] }, { headers: { "Cache-Control": "no-store" } });
  try {
    return Response.json({ teachers: await teachersOwnedBy(account) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[auth/teachers]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
