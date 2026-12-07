// Turn a teacher's study material, in whatever form they have it, into text notes the AI can cite.
//   .md .txt .csv .json      read as is
//   .html .htm               tags stripped
//   .pdf                     text layer (pdfjs, the same library the web app uses; scanned PDFs have no text layer)
//   .docx                    Word: paragraphs from word/document.xml
//   audio / video            transcribed by the app's /api/teachers/transcribe (a class recording, a voice note)
// Each file becomes one "## <title>" section, so an answer can say which file it came from.
import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { inflateRawSync } from "node:zlib";

const AUDIO = new Set([".mp3", ".m4a", ".wav", ".ogg", ".oga", ".opus", ".webm", ".mp4", ".aac", ".flac"]);
const IMAGE = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".gif"]);

const title = (file) => basename(file, extname(file)).replace(/[-_]+/g, " ").trim();

async function pdfText(buf) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true, verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    const text = c.items.map((it) => it.str + (it.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim();
    if (text) pages.push(`(p. ${i})\n${text}`);
  }
  return pages.join("\n\n");
}

/** Read one entry out of a .zip (a .docx is a zip) without a zip library. */
function unzipEntry(buf, name) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("not a zip file");
  let p = buf.readUInt32LE(eocd + 16);
  const count = buf.readUInt16LE(eocd + 10);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extra = buf.readUInt16LE(p + 30);
    const comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    if (buf.toString("utf8", p + 46, p + 46 + nameLen) === name) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      return method === 0 ? data : inflateRawSync(data);
    }
    p += 46 + nameLen + extra + comment;
  }
  throw new Error(`${name} not found`);
}

function docxText(buf) {
  const xml = unzipEntry(buf, "word/document.xml").toString("utf8");
  return xml
    .split(/<\/w:p>/)
    .map((para) => [...para.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""))
    .filter((s) => s.trim())
    .join("\n")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

function htmlText(s) {
  return s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|div|li|h[1-6]|tr|br)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function transcribe(base, file, buf) {
  if (buf.length > 4_000_000) throw new Error("over 4 MB: split the recording, or export it as low-bitrate MP3/Opus");
  const fd = new FormData();
  fd.append("file", new Blob([buf]), basename(file));
  const r = await fetch(`${base}/api/teachers/transcribe`, { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`transcription failed: ${j.error ?? r.status}`);
  return j.text;
}

/** -> { kind, title, text } for one file. Throws a readable error for what cannot be read. */
export async function readMaterial(base, file) {
  const ext = extname(file).toLowerCase();
  const buf = readFileSync(file);
  const t = title(file);
  if (ext === ".pdf") {
    const text = await pdfText(buf);
    if (text.length < 40) throw new Error("this PDF has no text layer (a scan). Export it with OCR, or record yourself explaining it");
    return { kind: "PDF", title: t, text };
  }
  if (ext === ".docx") return { kind: "Word", title: t, text: docxText(buf) };
  if (ext === ".html" || ext === ".htm") return { kind: "web page", title: t, text: htmlText(buf.toString("utf8")) };
  if (AUDIO.has(ext)) return { kind: "recording", title: `${t} (from a recording)`, text: await transcribe(base, file, buf) };
  if (IMAGE.has(ext)) throw new Error("photos of notes are not read yet: type them, scan them to a PDF with OCR, or record yourself explaining them");
  if (statSync(file).size > 2_000_000) throw new Error("text file over 2 MB");
  return { kind: "text", title: t, text: buf.toString("utf8") };
}

/** All files -> one notes document, plus a line per file for the log. */
export async function buildNotes(base, files) {
  const parts = [];
  const log = [];
  for (const f of files) {
    const t0 = performance.now();
    try {
      const m = await readMaterial(base, f);
      const text = m.text.trim();
      // Markdown files usually carry their own headings: keep them; give the rest one heading per file.
      parts.push(/^#{1,3} /m.test(text) ? text : `## ${m.title}\n\n${text}`);
      log.push({ file: f, ok: true, kind: m.kind, chars: text.length, secs: (performance.now() - t0) / 1000 });
    } catch (e) {
      log.push({ file: f, ok: false, error: e.message });
    }
  }
  return { notes: parts.join("\n\n"), log };
}
