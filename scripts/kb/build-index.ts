// Builds content/index.json, the prebuilt inverted index that lib/server/retrieval.ts loads lazily.
//   npm run kb:build
// Run it after changing content/*.json. A test (lib/server/kb-index.test.ts) fails when the file is stale.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { buildIndex, serializeIndex } from "../../lib/server/kb-index";
import { loadNotes, loadQuestions } from "../../lib/server/retrieval";

const dir = path.join(process.cwd(), "content");
const [notes, qs] = await Promise.all([loadNotes(dir), loadQuestions(dir)]);
const ix = buildIndex(notes, qs);
const file = path.join(dir, "index.json");
const json = JSON.stringify(serializeIndex(ix));
writeFileSync(file, json);
console.log(`index.json: ${ix.docs.length} docs (${notes.length} notes, ${qs.length} questions), ${ix.postings.size} terms, ${(json.length / 1e6).toFixed(2)} MB`);
