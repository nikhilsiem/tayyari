#!/usr/bin/env node
// Imports community PYQ datasets from Hugging Face into content/questions-pyq.json (practice section + retrieval).
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node --no-warnings scripts/kb/import-pyqs.mjs [--out content/questions-pyq.json]
//   then: npm run kb:build   (re-indexes content/)
// Every question keeps `source`, `licence`, `sourceUrl` and `trust: "community"`: drop a dataset by filtering on `source`.
// Files are downloaded from huggingface.co/datasets/<id>/resolve/main/<path>; nothing is committed except the filtered result.
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { dedupeKey, fromCk, fromNeet, fromSoughed } from "./pyq-normalize.mjs";

const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "content/questions-pyq.json";
const HF = "https://huggingface.co/datasets";
const get = async (id, path) => {
  const res = await fetch(`${HF}/${id}/resolve/main/${path}`, { redirect: "follow" });
  if (!res.ok) throw new Error(`${id}/${path}: ${res.status}`);
  return res.text();
};

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cell += '"', i++);
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n") (row.push(cell.replace(/\r$/, "")), rows.push(row), (row = []), (cell = ""));
    else cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const all = [];
const stats = {};
const take = (name, rows, fn) => {
  let ok = 0;
  for (const r of rows) {
    const q = fn(r);
    if (q) (all.push(q), ok++);
  }
  stats[name] = `${ok}/${rows.length}`;
};

for (const s of ["physics", "chemistry", "mathematics"]) {
  const rows = [];
  for (const sp of ["train", "test"]) rows.push(...(await get("soughed/jee-main-questions", `${s}/${sp}.jsonl`)).split("\n").filter(Boolean).map((l) => JSON.parse(l)));
  take(`soughed/${s}`, rows, fromSoughed);
}
take("CK0607", parseCsv(await get("CK0607/2025-Jee-Mains-Question", "math_with_uuid.csv")), fromCk);
take("dipikakhullar/neet", JSON.parse(await get("dipikakhullar/neet", "en_huggingface_upload.json")), fromNeet);

// de-duplicate (also against the hand-written bank)
const seen = new Set(JSON.parse(readFileSync("content/questions.json", "utf8")).questions.map(dedupeKey));
const questions = [];
const ids = new Set();
for (const q of all) {
  const k = dedupeKey(q);
  if (seen.has(k) || ids.has(q.id)) continue;
  seen.add(k);
  ids.add(q.id);
  questions.push(q);
}
const doc = {
  version: new Date().toISOString().slice(0, 10),
  license: "Community datasets, each question carries its own source and licence. Papers belong to NTA. Unreviewed: answers and solutions may contain errors.",
  count: questions.length,
  questions,
};
writeFileSync(out, JSON.stringify(doc));
const by = {};
for (const q of questions) by[`${q.exam[0]}/${q.subject}`] = (by[`${q.exam[0]}/${q.subject}`] ?? 0) + 1;
console.log("kept per source:", stats, "\nafter de-dup:", questions.length, by, `\nwritten ${out} (${(JSON.stringify(doc).length / 1e6).toFixed(2)} MB)`);
