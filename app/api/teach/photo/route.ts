import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { teacherFromRequest } from "@/lib/teachers/auth";
import { getPhoto, setPhoto } from "@/lib/teachers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 300_000;

/** GET -> the signed-in teacher's own photo. POST image/jpeg (the browser resizes it to ~512 px) -> saved. DELETE -> removed. */
export async function GET(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return new Response(null, { status: 401 });
  const buf = await getPhoto(t.id);
  return buf ? new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" } }) : new Response(null, { status: 404 });
}

export async function POST(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  if (!rateLimit(`teach-photo:${clientIp(req)}`, 6, 3)) return tooManyRequests();
  if (!(req.headers.get("content-type") ?? "").startsWith("image/jpeg")) return jsonError("bad_type", 415);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 2000 || buf.length > MAX_BYTES) return jsonError("bad_size", 413);
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return jsonError("bad_image", 400);
  await setPhoto(t.id, buf.toString("base64"));
  return Response.json({ ok: true });
}

export async function DELETE(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  await setPhoto(t.id, null);
  return new Response(null, { status: 204 });
}
