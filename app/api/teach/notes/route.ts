import { NextResponse } from "next/server";
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { teacherFromRequest } from "@/lib/teachers/auth";
import { IngestError, MAX_UPLOAD_BYTES, chunkText, extractText } from "@/lib/teachers/ingest";
import { addNotes, countNotes, deleteNote } from "@/lib/teachers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_NOTES = 400;

/**
 * POST multipart {file, title?} or JSON {title, text} -> { added }. Extracts text, splits it into notes, and saves them.
 * DELETE ?id=<note id> removes one note.
 */
export async function POST(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  if (!rateLimit(`teach-notes:${t.id}`, 20, 10)) return tooManyRequests();
  try {
    let title = "";
    let text = "";
    let source = "typed";
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return jsonError("no_file", 400);
      if (file.size > MAX_UPLOAD_BYTES) return jsonError("too_big", 413, { message: "That file is larger than 4 MB." });
      text = await extractText(file.name, new Uint8Array(await file.arrayBuffer()));
      title = String(form.get("title") ?? "").trim() || file.name.replace(/\.[^.]+$/, "");
      source = `file: ${file.name}`;
    } else {
      const b = (await req.json().catch(() => null)) as { title?: unknown; text?: unknown; source?: unknown } | null;
      if (typeof b?.text !== "string") return jsonError("no_text", 400);
      text = b.text;
      title = typeof b.title === "string" ? b.title : "";
      if (typeof b.source === "string" && /^(recording|typed): /.test(b.source)) source = b.source.slice(0, 100);
    }
    const chunks = chunkText(title, text);
    if ((await countNotes(t.id)) + chunks.length > MAX_NOTES) return jsonError("note_limit", 409, { message: `A teacher can keep up to ${MAX_NOTES} notes.` });
    const added = await addNotes(t.id, chunks, source);
    return NextResponse.json({ added }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof IngestError) return jsonError(e.code, 400, { message: e.message });
    console.error("[teach/notes]", (e as Error).message, clientIp(req));
    return jsonError("unavailable", 503);
  }
}

export async function DELETE(req: Request): Promise<Response> {
  const t = await teacherFromRequest(req).catch(() => null);
  if (!t) return jsonError("not_signed_in", 401);
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return jsonError("bad_request", 400);
  return (await deleteNote(t.id, id)) ? new Response(null, { status: 204 }) : jsonError("not_found", 404);
}
