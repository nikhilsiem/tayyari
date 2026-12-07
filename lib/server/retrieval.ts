// Retrieval over the Brightor notes and question bank, with no database and no embeddings.
//  - content/index.json is a PREBUILT inverted index (npm run kb:build), loaded lazily on first use. If it is
//    missing (or TAYYARI_CONTENT_DIR points at a folder without one) the index is built in memory from
//    concepts.json, notes-*.json and questions.json.
//  - BM25 with field boosts (title, aliases, formulas), whole-title phrase boost, same-unit boost.
//  - content/aliases.json maps Hindi/other-language terms to English, and non-English queries are rewritten
//    to English keywords by one short LLM call (lib/server/query-rewrite.ts).
//  - Returns a retrieval confidence the prompt can use to decide between "ground in notes" and "be careful".
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ContextSnippet } from "../prompts";
import {
  buildAliasMatcher,
  buildIndex as buildIndexCore,
  deserializeIndex,
  expandAliases,
  isEnglishQuery,
  searchEx,
  type AliasMatcher,
  type Index,
  type NoteLike,
  type QuestionLike,
  type RetrievalConfidence,
} from "./kb-index";
import { rewriteQuery } from "./query-rewrite";

export { tokenize, UNIT_BOOST } from "./kb-index";
export type { Index, RetrievalConfidence } from "./kb-index";

export function buildIndex(concepts: NoteLike[], questions: QuestionLike[]): Index {
  return buildIndexCore(concepts, questions);
}

export function search(index: Index, query: string, k = 4): ContextSnippet[] {
  return searchEx(index, query, k).hits;
}

/** Accept either a bare array or an object wrapping one ({concepts: [...]}, {questions: [...]}, {items: [...]}). */
function asArray<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    for (const k of [key, "items", "data"]) if (Array.isArray(o[k])) return o[k] as T[];
  }
  return [];
}

async function loadJson<T>(file: string, key: string): Promise<T[]> {
  try {
    return asArray<T>(JSON.parse(await readFile(file, "utf8")), key);
  } catch {
    return []; // Missing or malformed content is tolerated: retrieval simply returns nothing.
  }
}

export function contentDir(): string {
  return process.env.TAYYARI_CONTENT_DIR || path.join(process.cwd(), "content");
}

/** concepts.json plus every notes-*.json in the folder (sorted, so ids resolve the same everywhere). */
export async function loadNotes(dir: string): Promise<NoteLike[]> {
  const out = await loadJson<NoteLike>(path.join(dir, "concepts.json"), "concepts");
  let files: string[] = [];
  try {
    files = (await readdir(dir)).filter((f) => /^notes-.*\.json$/.test(f)).sort();
  } catch {
    /* no folder */
  }
  for (const f of files) out.push(...(await loadJson<NoteLike>(path.join(dir, f), "concepts")));
  return out;
}

/** questions.json plus every questions-*.json (imported previous-year questions, see scripts/kb/import-pyqs.mjs). */
export async function loadQuestions(dir: string): Promise<QuestionLike[]> {
  const out = await loadJson<QuestionLike>(path.join(dir, "questions.json"), "questions");
  let files: string[] = [];
  try {
    files = (await readdir(dir)).filter((f) => /^questions-.*\.json$/.test(f)).sort();
  } catch {
    /* no folder */
  }
  for (const f of files) out.push(...(await loadJson<QuestionLike>(path.join(dir, f), "questions")));
  return out;
}

async function loadAliasTable(dir: string): Promise<AliasMatcher | undefined> {
  try {
    const raw = JSON.parse(await readFile(path.join(dir, "aliases.json"), "utf8")) as { aliases?: Record<string, string[]> };
    return buildAliasMatcher(raw.aliases ?? {});
  } catch {
    return undefined;
  }
}

interface Loaded {
  index: Index;
  aliases?: AliasMatcher;
}
let loadedPromise: Promise<Loaded> | null = null;

async function load(): Promise<Loaded> {
  const dir = contentDir();
  const aliases = await loadAliasTable(dir);
  try {
    const pre = deserializeIndex(JSON.parse(await readFile(path.join(dir, "index.json"), "utf8")));
    if (pre && pre.docs.length) return { index: pre, aliases };
  } catch {
    /* fall through to an in-memory build */
  }
  const [c, q] = await Promise.all([loadNotes(dir), loadQuestions(dir)]);
  return { index: buildIndexCore(c, q), aliases };
}

function getLoaded(): Promise<Loaded> {
  if (!loadedPromise) {
    loadedPromise = load().then((l) => {
      if (!l.index.docs.length) loadedPromise = null; // content not produced yet: retry on a later request
      return l;
    });
  }
  return loadedPromise;
}

/** Test hook: forget the cached index. */
export function resetRetrievalCache(): void {
  loadedPromise = null;
}

export interface RetrievalResult {
  snippets: ContextSnippet[];
  confidence: RetrievalConfidence;
  /** The text actually searched (query + alias terms + LLM keywords), for logs and the eval. */
  searched: string;
  rewritten?: string;
}

const NO_RESULT: RetrievalResult = { snippets: [], confidence: { level: "none", coverage: 0, topScore: 0 }, searched: "" };

/**
 * Top-k snippets plus a confidence signal. Non-English queries get alias expansion first; the LLM keyword
 * rewrite is added when `rewrite` allows it (voice mode passes a short timeout or skips it for latency).
 */
export async function retrieveEx(
  query: string,
  opts: { k?: number; rewrite?: boolean; rewriteTimeoutMs?: number } = {},
): Promise<RetrievalResult> {
  try {
    const { index, aliases } = await getLoaded();
    let searched = query;
    let rewritten: string | undefined;
    if (!isEnglishQuery(query)) {
      const terms = expandAliases(query, aliases);
      if (terms.length) searched += " " + terms.join(" ");
      if (opts.rewrite !== false) {
        const r = await rewriteQuery(query, { timeoutMs: opts.rewriteTimeoutMs });
        if (r.keywords) {
          rewritten = r.keywords;
          searched += " " + r.keywords;
        }
      }
    }
    const { hits, confidence } = searchEx(index, searched, opts.k ?? 4);
    return { snippets: hits, confidence, searched, rewritten };
  } catch {
    return NO_RESULT;
  }
}

/** Top-k curriculum snippets for a query. Never throws. */
export async function retrieve(query: string, k = 4): Promise<ContextSnippet[]> {
  return (await retrieveEx(query, { k })).snippets;
}

/** Sizes for the report: documents and distinct terms in the loaded index. */
export async function indexStats(): Promise<{ docs: number; terms: number }> {
  const { index } = await getLoaded();
  return { docs: index.docs.length, terms: index.postings.size };
}
