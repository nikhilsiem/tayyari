import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { teacherFromRequest } from "@/lib/teachers/auth";
import { isVoice } from "@/lib/teachers/voices";
import { listNotes, updateProfile } from "@/lib/teachers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET -> the signed-in teacher, their notes and status. PATCH {name?, tagline?, subjects?, style?} -> updated profile. */
export async function GET(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  return NextResponse.json({ teacher: t, notes: await listNotes(t.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  const b = (await req.json().catch(() => null)) as { name?: unknown; tagline?: unknown; subjects?: unknown; style?: unknown; voice?: unknown } | null;
  if (!b) return jsonError("bad_request", 400);
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const subjects = Array.isArray(b.subjects) ? b.subjects.filter((s): s is string => typeof s === "string").map((s) => s.trim()).filter(Boolean).slice(0, 8) : undefined;
  const updated = await updateProfile(t.id, { name: str(b.name), tagline: str(b.tagline), subjects, style: str(b.style), voice: isVoice(b.voice) ? b.voice : undefined });
  return NextResponse.json({ teacher: updated });
}
