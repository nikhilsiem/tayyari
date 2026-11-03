// Draw the committed stratified sample from the full JEEBench dataset (see fetch-jeebench.mjs).
//   node scripts/eval/sample-jeebench.mjs <path/to/dataset.json> [perCell=5] [seed=20261103]
// Cells: subject (physics, chemistry, maths) x answer type (single-correct MCQ, multiple-correct MCQ,
// integer, numeric) -> 12 cells x perCell. Problems that need a figure are skipped (our text-only tiers).
// Writes scripts/eval/data/jeebench-sample.json (deterministic for a given seed).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const [file, perCellArg, seedArg] = process.argv.slice(2);
if (!file) throw new Error("usage: node scripts/eval/sample-jeebench.mjs <dataset.json> [perCell] [seed]");
const perCell = Number(perCellArg ?? 5);
let seed = Number(seedArg ?? 20261103) >>> 0;
const rnd = () => {
  // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const SUBJECT = { phy: "physics", chem: "chemistry", math: "maths" };
const TYPE = { MCQ: "mcq_single", "MCQ(multiple)": "mcq_multiple", Integer: "integer", Numeric: "numeric" };

const all = JSON.parse(readFileSync(file, "utf8"));
const out = [];
for (const subject of Object.keys(SUBJECT)) {
  for (const type of Object.keys(TYPE)) {
    const pool = all.filter((p) => p.subject === subject && p.type === type && !/includegraphics|figure|diagram/i.test(p.question));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const p of pool.slice(0, perCell)) {
      out.push({
        id: `jeeb-${p.description.replace(/\D/g, "")}-${p.index}`,
        source: `JEEBench: ${p.description}, question ${p.index}`,
        subject: SUBJECT[subject],
        type: TYPE[type],
        question: p.question,
        gold: String(p.gold),
      });
    }
  }
}
const license = readFileSync(new URL("./data/JEEBENCH-LICENSE.txt", import.meta.url), "utf8");
const here = path.dirname(fileURLToPath(import.meta.url));
writeFileSync(
  path.join(here, "data", "jeebench-sample.json"),
  JSON.stringify(
    {
      notice:
        "Sample of JEEBench (Chandak et al., EMNLP 2023; github.com/dair-iitd/jeebench), MIT licence below. For INTERNAL evaluation only: do not bundle into the app or show to students (the exam papers are copyrighted by the IITs).",
      license: license.trim(),
      seed: Number(seedArg ?? 20261103),
      perCell,
      problems: out,
    },
    null,
    1,
  ) + "\n",
);
console.log(`wrote ${out.length} problems`);
