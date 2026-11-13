// hit@4: does the context retrieved for each eval question contain the concept it needs?
//   npx vite-node scripts/kb/eval/hit-at-4.ts [contentDir]       (no network; LLM rewrite only with --rewrite)
// "need" terms are written per question in eval.json; a hit means any term occurs in the title or text of any of the top 4.
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildIndex as legacyBuild, search as legacySearch } from "./legacy-retrieval";
import { resetRetrievalCache, retrieveEx, loadNotes, loadQuestions } from "../../../lib/server/retrieval";
import { buildAliasMatcher, expandAliases, searchEx, buildIndex } from "../../../lib/server/kb-index";

interface Q { id: string; q?: string; question?: string; need: string[]; type?: string; subject?: string; level?: string }
const here = path.dirname(new URL(import.meta.url).pathname);
const evalQs: Q[] = (JSON.parse(readFileSync(path.join(here, "eval.json"), "utf8")) as Q[]).filter((x) => x.type !== "trap");
const ml: Q[] = JSON.parse(readFileSync(path.join(here, "multilingual-queries.json"), "utf8"));
const dirArg = process.argv.slice(2).find((a) => !a.startsWith("--"));
const dir = path.resolve(dirArg ?? "content");
const withRewrite = process.argv.includes("--rewrite");
const hit = (snips: { title: string; text: string }[], need: string[]) => snips.some((s) => need.some((n) => (s.title + " " + s.text).toLowerCase().includes(n.toLowerCase())));

// STRICT hit: a top-4 concept NOTE whose title or aliases contain a need term (questions and incidental mentions do not count).
let noteName = new Map<string, string>();
const strict = (snips: { id: string }[], need: string[]) => snips.some((s) => { const t = noteName.get(s.id); return !!t && need.some((n) => t.includes(n.toLowerCase())); });
const [notes, qs] = await Promise.all([loadNotes(dir), loadQuestions(dir)]);
noteName = new Map(notes.map((n) => [n.id, `${n.title} ${(n.aliases ?? []).join(" ")}`.toLowerCase()]));
const legacyIx = legacyBuild(notes.filter((n) => !/^(con-)/.test(n.id) ? false : true) as never, qs as never); // legacy sees only the original 50 notes + questions
const newIx = buildIndex(notes, qs);
const aliasRaw = JSON.parse(readFileSync(path.join(dir, "aliases.json"), "utf8")) as { aliases: Record<string, string[]> };
const am = buildAliasMatcher(aliasRaw.aliases);

const tally = (name: string, f: (q: Q) => boolean, list: Q[]) => {
  const by: Record<string, [number, number]> = {};
  let h = 0;
  for (const q of list) {
    const ok = f(q);
    h += ok ? 1 : 0;
    const key = `${q.subject}/${q.level}`;
    (by[key] ??= [0, 0])[1]++;
    if (ok) by[key]![0]++;
  }
  console.log(`${name}: ${h}/${list.length} = ${((100 * h) / list.length).toFixed(1)}%`);
  return by;
};

console.log(`content dir ${dir}: ${notes.length} notes, ${qs.length} questions`);
const text = (q: Q) => q.question ?? q.q ?? "";
tally("EN  legacy retriever, original content", (q) => hit(legacySearch(legacyIx, text(q), 4), q.need), evalQs);
tally("EN  STRICT legacy", (q) => strict(legacySearch(legacyIx, text(q), 4), q.need), evalQs);
tally("EN  STRICT new retriever, all content", (q) => strict(searchEx(newIx, text(q), 4).hits, q.need), evalQs);
tally("EN  STRICT new retriever, original 50 notes only", (q) => strict(searchEx(buildIndex(notes.filter((n) => n.id.startsWith("con-")), qs), text(q), 4).hits, q.need), evalQs);
tally("EN  new retriever, same content only", (q) => hit(searchEx(buildIndex(notes.filter((n) => n.id.startsWith("con-")), qs), text(q), 4).hits, q.need), evalQs);
const bySub = tally("EN  new retriever, all content", (q) => hit(searchEx(newIx, text(q), 4).hits, q.need), evalQs);
// confidence calibration
const cal: Record<string, [number, number]> = {};
for (const q of evalQs) {
  const r = searchEx(newIx, text(q), 4);
  (cal[r.confidence.level] ??= [0, 0])[1]++;
  if (strict(r.hits, q.need)) cal[r.confidence.level]![0]++;
}
console.log("confidence vs STRICT hit (hits/total):", JSON.stringify(cal));
console.log("by subject/level:", JSON.stringify(bySub));
const misses = evalQs.filter((q) => !strict(searchEx(newIx, text(q), 4).hits, q.need)).map((q) => q.id);
console.log("STRICT misses (new, all content):", misses.join(" "));

console.log("--- multilingual (Hindi / Tamil / Telugu / Bengali / Hinglish)");
tally("ML  legacy retriever", (q) => hit(legacySearch(legacyIx, text(q), 4), q.need), ml);
tally("ML  new retriever, no alias map", (q) => hit(searchEx(newIx, text(q), 4).hits, q.need), ml);
tally("ML  new retriever + alias map", (q) => hit(searchEx(newIx, text(q) + " " + expandAliases(text(q), am).join(" "), 4).hits, q.need), ml);
if (withRewrite) {
  process.env.TAYYARI_CONTENT_DIR = dir;
  resetRetrievalCache();
  let h = 0;
  for (const q of ml) {
    const r = await retrieveEx(text(q), { k: 4 });
    const ok = hit(r.snippets, q.need);
    h += ok ? 1 : 0;
    console.log(ok ? "  ok  " : "  MISS", q.id, "| rewrite:", r.rewritten ?? "-", "| conf", r.confidence.level);
    await new Promise((r2) => setTimeout(r2, 1500));
  }
  console.log(`ML  new + alias map + LLM rewrite: ${h}/${ml.length}`);
}
