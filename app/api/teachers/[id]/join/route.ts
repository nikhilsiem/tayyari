// A student joins a batch-only teacher with the code the teacher shared: POST { code } -> sets the join cookie.
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { batchCookie, joinBatch } from "@/lib/server/teachers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  // Slow enough that guessing a 6-character code is hopeless.
  if (!rateLimit(`join:${clientIp(req)}`, 6, 6)) return tooManyRequests();
  const b = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const proof = typeof b?.code === "string" ? await joinBatch(id, b.code) : null;
  if (!proof) return jsonError("wrong_code", 403);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return Response.json({ ok: true }, { headers: { "Set-Cookie": `${batchCookie(id)}=${proof}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}` } });
}
