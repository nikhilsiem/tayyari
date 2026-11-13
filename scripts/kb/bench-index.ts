// Cold-start and memory of the prebuilt index, real and scaled to ~8k synthetic chunks.
//   node --expose-gc node_modules/.bin/vite-node scripts/kb/bench-index.ts
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildIndex, deserializeIndex, searchEx, serializeIndex } from "../../lib/server/kb-index";
import { loadNotes, loadQuestions } from "../../lib/server/retrieval";

const mb = (n: number) => (n / 1e6).toFixed(1);
function bench(label: string, file: string) {
  (globalThis as { gc?: () => void }).gc?.();
  const h0 = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  const raw = readFileSync(file, "utf8");
  const ix = deserializeIndex(JSON.parse(raw))!;
  const t1 = performance.now();
  const ts: number[] = [];
  for (let i = 0; i < 50; i++) {
    const a = performance.now();
    searchEx(ix, "rolling sphere down incline kinetic energy moment of inertia", 4);
    ts.push(performance.now() - a);
  }
  (globalThis as { gc?: () => void }).gc?.();
  const h1 = process.memoryUsage().heapUsed;
  ts.sort((a, b) => a - b);
  console.log(`${label}: ${ix.docs.length} docs, file ${mb(raw.length)} MB, load+parse ${(t1 - t0).toFixed(0)} ms, heap +${mb(h1 - h0)} MB, search p50 ${ts[25]!.toFixed(2)} ms p95 ${ts[47]!.toFixed(2)} ms`);
}
const dir = path.join(process.cwd(), "content");
bench("real content", path.join(dir, "index.json"));
const [notes, qs] = await Promise.all([loadNotes(dir), loadQuestions(dir)]);
const big: typeof notes = [];
for (let r = 0; r < 40; r++) for (const n of notes) big.push({ ...n, id: `${n.id}-x${r}`, title: `${n.title} ${r}`, body: `${n.body} variant${r} ${"tok" + ((r * 7919) % 997)}` });
const tmp = path.join(mkdtempSync(path.join(tmpdir(), "kbb-")), "big.json");
writeFileSync(tmp, JSON.stringify(serializeIndex(buildIndex(big, []))));
bench("synthetic x40", tmp);
console.log(`(synthetic = ${big.length} copies of the real notes with varied text; real 5-10k distinct notes will have more distinct terms)`);
