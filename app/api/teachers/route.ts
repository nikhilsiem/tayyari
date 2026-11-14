import { NextResponse } from "next/server";
import { liveTeachers } from "@/lib/teachers/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET -> the teachers a student can pick: Vigya and every live teacher (public fields only). */
export async function GET(): Promise<Response> {
  const list = await liveTeachers();
  return NextResponse.json(
    {
      teachers: list.map((t) => ({ id: t.id, name: t.name, tagline: t.tagline, subjects: t.subjects, gender: t.gender, photo: t.builtIn ? "/avatar/vigya-face.jpg" : t.hasPhoto ? `/api/teachers/photo?id=${t.id}` : null, builtIn: t.builtIn })),
    },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
