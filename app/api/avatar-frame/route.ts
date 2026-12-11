import { dbEnabled, sql } from "@/lib/server/db";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One captured frame of the hosted (Simli) avatar's own video, shared by everyone: the app uses it as the still
// picture so the picture and the video are the same face, framing and background. The first valid upload wins
// (the pilot cookie already gates this route); without DATABASE_URL it lives in memory for the dev server.

const MAX_BYTES = 200_000;
let memory: string | null = null;
let ensured = false;

const face = (): string => (process.env.SIMLI_FACE_ID ?? "default").trim();

async function ensure(): Promise<void> {
  if (ensured) return;
  await sql()`create table if not exists avatar_frame (face text primary key, b64 text not null, created_at timestamptz not null default now())`;
  ensured = true;
}

async function read(): Promise<Buffer | null> {
  if (!dbEnabled()) return memory ? Buffer.from(memory, "base64") : null;
  await ensure();
  const rows = await sql()`select b64 from avatar_frame where face = ${face()}`;
  const b64 = rows[0]?.b64;
  return typeof b64 === "string" ? Buffer.from(b64, "base64") : null;
}

/** GET -> the stored JPEG, or 204 (no content) when nobody has captured one yet: not an error, so no console noise. */
export async function GET(): Promise<Response> {
  try {
    const buf = await read();
    if (!buf) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=300" } });
  } catch (e) {
    console.error("[avatar-frame]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

/** POST image/jpeg (<= 200 KB) -> { stored }. Only stores when nothing is stored yet. */
export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`avatar-frame:${clientIp(req)}`, 6, 3)) return tooManyRequests();
  if (!(req.headers.get("content-type") ?? "").startsWith("image/jpeg")) return jsonError("bad_type", 415);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 2000 || buf.length > MAX_BYTES) return jsonError("bad_size", 413);
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return jsonError("bad_image", 400);
  try {
    if (await read()) return Response.json({ stored: false }, { headers: { "Cache-Control": "no-store" } });
    const b64 = buf.toString("base64");
    if (!dbEnabled()) memory = b64;
    else await sql()`insert into avatar_frame (face, b64) values (${face()}, ${b64}) on conflict (face) do nothing`;
    return Response.json({ stored: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[avatar-frame]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
