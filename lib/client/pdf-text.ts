// Browser-only: the text of a PDF (class notes, formula sheets), page by page, with pdf.js. Loaded on demand from the
// teacher creator, so students never download it. Scanned PDFs (pictures of pages) have no text: we say so.
export interface PdfText {
  text: string;
  pages: number;
  /** Pages with almost no text (likely scanned). */
  emptyPages: number;
}

export async function pdfToText(file: File, maxChars: number): Promise<PdfText> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const parts: string[] = [];
  let total = 0;
  let emptyPages = 0;
  const title = file.name.replace(/\.pdf$/i, "");
  for (let p = 1; p <= doc.numPages && total < maxChars; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Rebuild lines: pdf.js gives positioned runs; a run that ends a line has hasEOL.
    let s = "";
    for (const it of content.items as { str?: string; hasEOL?: boolean }[]) {
      if (typeof it.str !== "string") continue;
      s += it.str + (it.hasEOL ? "\n" : "");
    }
    s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (s.length < 20) {
      emptyPages++;
      continue;
    }
    // Head each page with its own first line ("Kinematics"), so topics read well; the page number stays in brackets.
    const first = s.split("\n")[0]!.trim();
    const heading = first.length >= 3 && first.length <= 60 ? `${first} (${title}, p. ${p})` : `${title}, page ${p}`;
    const chunk = `# ${heading}\n\n${s}`;
    parts.push(chunk);
    total += chunk.length + 2;
  }
  await doc.destroy();
  return { text: parts.join("\n\n").slice(0, maxChars), pages: doc.numPages, emptyPages };
}
