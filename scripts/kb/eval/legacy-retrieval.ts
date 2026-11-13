// FROZEN COPY of the pre-upgrade retriever (for the before/after measurement only; not used by the app).
// Small in-memory BM25 retriever over content/concepts.json and content/questions.json.
// Files are loaded lazily on first use; missing or malformed files yield an empty index.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Concept, Question } from "../../../lib/types";
import type { ContextSnippet } from "../../../lib/prompts";

const STOPWORDS = new Set(
  "a an the of to in on for and or is are was were be been it this that these those what which how why when where who whom with as at by from into about can could should would will do does did i me my we our you your he she they them their its if then than so not no yes please explain tell find give solve show".split(
    " ",
  ),
);

/** Lowercase and split on anything that is not a letter, mark or digit (works for Indic scripts). */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter(
    (t) => !STOPWORDS.has(t) && (t.length > 1 || /\p{N}/u.test(t)),
  );
}

interface Doc {
  snippet: ContextSnippet;
  /** Syllabus unit, used to boost concept notes next to the best match (hybrid ranking). */
  unitId?: string;
  tf: Map<string, number>;
  len: number;
}

export interface Index {
  docs: Doc[];
  df: Map<string, number>;
  avgLen: number;
}

const MAX_SNIPPET_CHARS = 900;

function clip(s: string, n = MAX_SNIPPET_CHARS): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function conceptSnippet(c: Concept): { snippet: ContextSnippet; indexText: string } {
  const formulas = c.keyFormulas?.length ? `\nKey formulas: ${c.keyFormulas.join("; ")}` : "";
  const text = clip(`${c.body ?? ""}${formulas}`);
  return {
    snippet: { id: c.id, kind: "concept", title: `${c.subject}: ${c.title}`, text },
    // Title counts twice so concept names weigh more than incidental body words.
    indexText: `${c.title} ${c.title} ${c.subject} ${c.unitId} ${c.body ?? ""} ${(c.keyFormulas ?? []).join(" ")}`,
  };
}

function questionSnippet(q: Question): { snippet: ContextSnippet; indexText: string } {
  const opts = q.options?.length ? `\nOptions: ${q.options.map((o, i) => `(${String.fromCharCode(65 + i)}) ${o}`).join(" ")}` : "";
  const text = clip(`Q: ${q.question}${opts}\nAnswer: ${q.answer}\nSolution: ${q.solution ?? ""}`);
  return {
    snippet: { id: q.id, kind: "question", title: `${q.subject}: ${q.topic} (${(q.exam ?? []).join("/").toUpperCase()})`, text },
    indexText: `${q.topic} ${q.subject} ${q.unitId} ${q.question} ${(q.options ?? []).join(" ")} ${q.solution ?? ""}`,
  };
}

export function buildIndex(concepts: Concept[], questions: Question[]): Index {
  const docs: Doc[] = [];
  const df = new Map<string, number>();
  const add = ({ snippet, indexText }: { snippet: ContextSnippet; indexText: string }, unitId?: string) => {
    const tokens = tokenize(indexText);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    docs.push({ snippet, unitId, tf, len: tokens.length });
  };
  for (const c of concepts) if (c && c.id && c.title) add(conceptSnippet(c), c.unitId);
  for (const q of questions) if (q && q.id && q.question) add(questionSnippet(q), q.unitId);
  const avgLen = docs.length ? docs.reduce((s, d) => s + d.len, 0) / docs.length : 0;
  return { docs, df, avgLen };
}

const K1 = 1.2;
const B = 0.75;

export function search(index: Index, query: string, k = 4): ContextSnippet[] {
  const qTokens = [...new Set(tokenize(query))];
  if (!qTokens.length || !index.docs.length) return [];
  const N = index.docs.length;
  const scored: { doc: Doc; score: number }[] = [];
  for (const doc of index.docs) {
    let score = 0;
    for (const t of qTokens) {
      const f = doc.tf.get(t);
      if (!f) continue;
      const n = index.df.get(t) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (idf * f * (K1 + 1)) / (f + K1 * (1 - B + (B * doc.len) / (index.avgLen || 1)));
    }
    if (score > 0) scored.push({ doc, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const kk = Math.max(0, k);
  // Hybrid step (no vector DB yet): the unit of the best hits is the likely topic, so concept notes of
  // that unit are boosted. A solved example on "rolling down an incline" then brings the unit's
  // "rotational motion" note with it even when the note shares few words with the question.
  const anchor = anchorUnit(scored);
  if (anchor) {
    for (const x of scored) if (x.doc.snippet.kind === "concept" && x.doc.unitId === anchor) x.score *= UNIT_BOOST;
    scored.sort((a, b) => b.score - a.score);
  }
  let top = scored.slice(0, kk);
  // Keep at least one concept note when the query matched any, so answers can cite the syllabus.
  if (kk >= 2 && top.length === kk && !top.some((x) => x.doc.snippet.kind === "concept")) {
    // Prefer a concept that matched; else the unit's first note even with no shared words (no stemming
    // yet, so "rolls" does not match "rolling"). The unit anchor keeps this from adding noise.
    const c =
      scored.find((x) => x.doc.snippet.kind === "concept" && (!anchor || x.doc.unitId === anchor)) ??
      (anchor ? index.docs.filter((d) => d.snippet.kind === "concept" && d.unitId === anchor).map((doc) => ({ doc, score: (top[0]?.score ?? 1) * 0.3 }))[0] : undefined);
    if (c) top = [...top.slice(0, kk - 1), c];
  }
  return top.map(({ doc, score }) => ({ ...doc.snippet, score: Math.round(score * 1000) / 1000 }));
}

/** Concept notes in the dominant unit of the top three hits get this score multiplier. */
export const UNIT_BOOST = 1.25;

function anchorUnit(scored: { doc: Doc; score: number }[]): string | undefined {
  const w = new Map<string, number>();
  for (const x of scored.slice(0, 3)) if (x.doc.unitId) w.set(x.doc.unitId, (w.get(x.doc.unitId) ?? 0) + x.score);
  let best: string | undefined;
  let bestW = 0;
  for (const [u, v] of w) if (v > bestW) [best, bestW] = [u, v];
  return best;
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

let indexPromise: Promise<Index> | null = null;

function getIndex(): Promise<Index> {
  if (!indexPromise) {
    const dir = contentDir();
    indexPromise = Promise.all([
      loadJson<Concept>(path.join(dir, "concepts.json"), "concepts"),
      loadJson<Question>(path.join(dir, "questions.json"), "questions"),
    ]).then(([c, q]) => {
      const idx = buildIndex(c, q);
      // If nothing loaded (content not produced yet), retry on a later request.
      if (!idx.docs.length) indexPromise = null;
      return idx;
    });
  }
  return indexPromise;
}

/** Test hook: forget the cached index. */
export function resetRetrievalCache(): void {
  indexPromise = null;
}

/** Top-k curriculum snippets for a query. Never throws. */
export async function retrieve(query: string, k = 4): Promise<ContextSnippet[]> {
  try {
    return search(await getIndex(), query, k);
  } catch {
    return [];
  }
}
