// "Organise my notes": the teacher's notes become knowledge cards, a few chunks per request (the browser calls again
// with `from` = next until done). Starting at 0 replaces the cards made from notes before. Owner only.
//   POST { from?: number } -> { added, next, total }   (next = null when done)
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { addCards, deleteCardsByRef } from "@/lib/server/teacher-knowledge";
import { chunkNotes, getTeacher, teacherNotesText } from "@/lib/server/teachers";
import { extractCards } from "@/lib/server/twin-extract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PER_CALL = 4;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const id = await ownerOnly(req, ctx, "from-notes", 20);
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => ({}))) as { from?: unknown };
  const from = Math.max(0, Math.floor(Number(b.from) || 0));
  try {
    const [t, notes] = await Promise.all([getTeacher(id), teacherNotesText(id)]);
    const chunks = chunkNotes(notes, 2400);
    if (!chunks.length) return jsonError("no_notes", 400);
    if (from === 0) await deleteCardsByRef(id, "notes:*");
    const part = chunks.slice(from, from + PER_CALL);
    const hint = { teacherName: t?.name ?? "the teacher", subjects: t?.subjects ?? [] };
    const results = await Promise.all(part.map((c) => extractCards(`${c.title}\n\n${c.text}`, hint, "notes", { timeoutMs: 45_000 })));
    let added = 0;
    for (let i = 0; i < part.length; i++) added += (await addCards(id, results[i]!.cards, `notes:${from + i}`)).length;
    const next = from + part.length;
    return Response.json({ added, next: next < chunks.length ? next : null, total: chunks.length });
  } catch (e) {
    console.error("[from-notes]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
