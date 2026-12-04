// GET /api/teachers/[id]/portrait -> the teacher's photo. URLs carry ?v=<updated time>, so they are cached for a long time.
import { jsonError } from "@/lib/server/http";
import { getPortrait } from "@/lib/server/teachers";

export const runtime = "nodejs";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const p = await getPortrait(id);
  if (!p) return jsonError("not_found", 404);
  const versioned = new URL(req.url).searchParams.has("v");
  return new Response(p.bytes as BodyInit, {
    headers: {
      "Content-Type": p.type,
      "Content-Length": String(p.bytes.length),
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
