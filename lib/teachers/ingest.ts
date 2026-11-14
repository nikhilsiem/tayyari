// Ingest: turn an uploaded file or pasted text into note chunks a teacher's knowledge can be searched from.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel functions accept request bodies up to ~4.5 MB
export const MAX_TEXT_CHARS = 400_000;

export class IngestError extends Error {
  constructor(public code: "too_big" | "unsupported" | "empty" | "unreadable", message: string) {
    super(message);
  }
}

const ext = (name: string) => name.toLowerCase().split(".").pop() ?? "";

/** Plain text out of a file. PDF, Word and text files today; audio and video need speech-to-text (next step). */
export async function extractText(name: string, bytes: Uint8Array): Promise<string> {
  if (bytes.length > MAX_UPLOAD_BYTES) throw new IngestError("too_big", "That file is larger than 4 MB.");
  const e = ext(name);
  try {
    if (["txt", "md", "markdown", "csv", "text"].includes(e)) return new TextDecoder("utf-8").decode(bytes);
    if (e === "pdf") {
      const { extractText: pdfText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await pdfText(pdf, { mergePages: true });
      return text;
    }
    if (e === "docx") {
      const mammoth = await import("mammoth");
      const r = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      return r.value;
    }
  } catch {
    throw new IngestError("unreadable", "I couldn't read that file. If it is a scanned PDF (a picture of pages), paste the text instead.");
  }
  if (["mp3", "wav", "m4a", "ogg", "mp4", "mov", "webm", "mkv"].includes(e))
    throw new IngestError("unsupported", "Audio and video are coming next. For now, paste the transcript or upload it as a PDF, Word or text file.");
  throw new IngestError("unsupported", "I can read PDF, Word (.docx), text and Markdown files, or pasted text.");
}

export interface Chunk { title: string; body: string }

/** Split text into note-sized chunks (about 80-700 words) at paragraph breaks. */
export function chunkText(title: string, raw: string): Chunk[] {
  const text = raw.replace(/\r/g, "").replace(/[ \t]+/g, " ").trim().slice(0, MAX_TEXT_CHARS);
  if (text.split(/\s+/).filter(Boolean).length < 8) throw new IngestError("empty", "There is not enough text there to save.");
  const paras = text.split(/\n{2,}|\n(?=[-*•\d]+[.)]?\s)/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  let cur: string[] = [];
  let words = 0;
  const flush = () => {
    if (cur.length) out.push(cur.join("\n\n"));
    cur = [];
    words = 0;
  };
  for (const p of paras) {
    const w = p.split(/\s+/).length;
    if (words + w > 700 && words >= 80) flush();
    if (w > 700) {
      // one huge paragraph: cut it by words
      const ws = p.split(/\s+/);
      for (let i = 0; i < ws.length; i += 600) {
        flush();
        cur.push(ws.slice(i, i + 600).join(" "));
        words = 600;
        flush();
      }
      continue;
    }
    cur.push(p);
    words += w;
  }
  flush();
  const t = title.trim().slice(0, 120) || "Notes";
  return out.map((body, i) => ({ title: out.length > 1 ? `${t} (part ${i + 1})` : t, body }));
}
