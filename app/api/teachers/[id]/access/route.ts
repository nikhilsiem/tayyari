// Who can use the teacher's AI: POST { batchOnly: boolean } -> { joinCode | null }. Turning it on (again) makes a new
// code, so students who joined with the old one must enter the new one. Owner only.
import { jsonError } from "@/lib/server/http";
import { ownerOnly, teacherAccountId } from "@/lib/server/teacher-auth";
import { batchCookie, joinBatch, setBatchOnly } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await ownerOnly(req, ctx, "access", 10);
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { batchOnly?: unknown } | null;
  if (typeof b?.batchOnly !== "boolean") return jsonError("bad_request", 400);
  const r = await setBatchOnly(id, req.headers.get("x-edit-key"), b.batchOnly, await teacherAccountId(req));
  if (!r) return jsonError("not_found_or_bad_key", 404);
  // The teacher's own browser joins at once, so "Try a call" keeps working.
  const proof = r.joinCode ? await joinBatch(id, r.joinCode) : null;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const headers: Record<string, string> = proof ? { "Set-Cookie": `${batchCookie(id)}=${proof}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}` } : {};
  return Response.json(r, { headers });
}
