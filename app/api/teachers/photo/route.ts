import { storeEnabled, getPhoto, teacherById } from "@/lib/teachers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?id=<teacher id> -> the teacher's photo, only while they are live (a teacher sees their own via /api/teach/photo). */
export async function GET(req: Request): Promise<Response> {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!storeEnabled() || !/^T-[A-Z0-9]{8}$/.test(id)) return new Response(null, { status: 404 });
  const t = await teacherById(id).catch(() => null);
  if (!t || t.status !== "live") return new Response(null, { status: 404 });
  const buf = await getPhoto(id).catch(() => null);
  if (!buf) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=300" } });
}
