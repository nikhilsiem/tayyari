import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/server/db";
import { jsonError } from "@/lib/server/http";
import { countNotes, createTeacher, listTeachers, setStatus } from "@/lib/teachers/store";
import { STATUSES, type TeacherStatus } from "@/lib/teachers/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function allowed(req: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || given.length !== token.length) return false;
  let d = 0;
  for (let i = 0; i < token.length; i++) d |= token.charCodeAt(i) ^ given.charCodeAt(i);
  return d === 0;
}

/** GET -> every teacher with note counts. POST {name, subjects?, tagline?} -> teacher + one-time invite link. PATCH {id, status}. */
export async function GET(req: Request): Promise<Response> {
  if (!allowed(req)) return jsonError("unauthorized", 401);
  if (!dbEnabled()) return jsonError("no_database", 503);
  const list = await listTeachers();
  const withCounts = await Promise.all(list.map(async (t) => ({ ...t, notes: await countNotes(t.id) })));
  return NextResponse.json({ teachers: withCounts }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request): Promise<Response> {
  if (!allowed(req)) return jsonError("unauthorized", 401);
  if (!dbEnabled()) return jsonError("no_database", 503);
  const b = (await req.json().catch(() => null)) as { name?: unknown; subjects?: unknown; tagline?: unknown } | null;
  const name = typeof b?.name === "string" ? b.name.trim() : "";
  if (name.length < 2) return jsonError("name_required", 400);
  const subjects = Array.isArray(b?.subjects) ? b!.subjects.filter((s): s is string => typeof s === "string").slice(0, 8) : [];
  const { teacher, inviteToken } = await createTeacher({ name, subjects, tagline: typeof b?.tagline === "string" ? b.tagline : "" });
  const origin = new URL(req.url).origin;
  return NextResponse.json({ teacher, inviteLink: `${origin}/teach/join?token=${inviteToken}` }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request): Promise<Response> {
  if (!allowed(req)) return jsonError("unauthorized", 401);
  if (!dbEnabled()) return jsonError("no_database", 503);
  const b = (await req.json().catch(() => null)) as { id?: unknown; status?: unknown } | null;
  if (typeof b?.id !== "string" || !(STATUSES as readonly unknown[]).includes(b.status)) return jsonError("bad_request", 400);
  const t = await setStatus(b.id, b.status as TeacherStatus);
  return t ? NextResponse.json({ teacher: t }) : jsonError("not_found", 404);
}
