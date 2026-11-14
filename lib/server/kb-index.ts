// Pure retrieval core: tokenizer, light stemmer, alias expansion, inverted index (BM25 with field
// weights), search with a confidence signal. No I/O and no imports from the app, so it runs both in
// the server (lib/server/retrieval.ts) and in the build script (scripts/kb/build-index.ts).

const STOPWORDS = new Set(
  "a an the of to in on for and or is are was were be been it this that these those what which how why when where who whom with as at by from into about can could should would will do does did i me my we our you your he she they them their its if then than so not no yes please explain tell find give solve show value exact".split(
    " ",
  ),
);

/** Lowercase and split on anything that is not a letter, mark or digit (works for Indic scripts). */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter(
    (t) => !STOPWORDS.has(t) && (t.length > 1 || /\p{N}/u.test(t)),
  );
}

/** Very light English stemmer (rolls/rolling -> roll). Non-ASCII tokens are returned unchanged. */
export function stem(t: string): string {
  if (t.length < 5 || !/^[a-z]+$/.test(t)) return t;
  let s = t;
  if (s.endsWith("ies") && s.length > 5) s = s.slice(0, -3) + "y";
  else if (s.endsWith("sses")) s = s.slice(0, -2);
  else if (s.endsWith("ing") && s.length > 5) s = undouble(s.slice(0, -3));
  else if (s.endsWith("ed") && s.length > 5) s = undouble(s.slice(0, -2));
  else if (s.endsWith("es") && /(x|ch|sh|s|z)es$/.test(s)) s = s.slice(0, -2);
  else if (s.endsWith("s") && !s.endsWith("ss") && !s.endsWith("us") && !s.endsWith("is")) s = s.slice(0, -1);
  return s;
}
function undouble(s: string): string {
  return /([b-df-hj-np-tv-z])\1$/.test(s) && !/(ll|ss|zz)$/.test(s) ? s.slice(0, -1) : s;
}

/** Tokens as indexed and queried: lowercased, stopwords removed, stemmed. */
export function analyze(text: string): string[] {
  return tokenize(text).map(stem);
}

/* ------------------------------------------------------------------------------------------ *
 * Alias expansion: "वेग" -> "velocity", so a Hindi (or other language) technical term matches an English note.
 * ------------------------------------------------------------------------------------------ */

/** canonical English term -> alias phrases in any language/script/romanisation. */
export type AliasTable = Record<string, string[]>;

export interface AliasMatcher {
  /** alias phrase (lowercased) -> canonical English terms */
  phrases: Map<string, string[]>;
}

export function buildAliasMatcher(table: AliasTable): AliasMatcher {
  const phrases = new Map<string, string[]>();
  for (const [canon, aliases] of Object.entries(table ?? {})) {
    for (const a of aliases ?? []) {
      const k = a.toLowerCase().normalize("NFC").trim();
      if (!k) continue;
      const cur = phrases.get(k) ?? [];
      if (!cur.includes(canon)) cur.push(canon);
      phrases.set(k, cur);
    }
  }
  return { phrases };
}

const NON_LATIN = /[^\u0000-ɏḀ-ỿ\s\p{P}\p{S}\p{N}]/u;
export const hasNonLatin = (s: string): boolean => NON_LATIN.test(s);

/** English terms for any alias found in the query. Indic aliases match as token prefixes (suffix-tolerant). */
export function expandAliases(query: string, m: AliasMatcher | undefined): string[] {
  if (!m || !m.phrases.size) return [];
  const text = query.toLowerCase().normalize("NFC");
  const toks: string[] = text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const out: string[] = [];
  const add = (xs: string[]) => xs.forEach((x) => out.includes(x) || out.push(x));
  for (const [phrase, canons] of m.phrases) {
    if (phrase.includes(" ")) {
      if (text.includes(phrase)) add(canons);
    } else if (hasNonLatin(phrase)) {
      if (toks.some((t) => t === phrase || (phrase.length >= 3 && t.startsWith(phrase)))) add(canons);
    } else if (toks.includes(phrase)) add(canons);
  }
  return out;
}

/* ------------------------------------------------------------------------------------------ *
 * Index
 * ------------------------------------------------------------------------------------------ */

export interface Snippet {
  id: string;
  kind: "concept" | "question";
  title: string;
  text: string;
  score?: number;
}

export interface DocMeta {
  snippet: Snippet;
  unitId?: string;
  level?: string;
  /** Unweighted token count, for BM25 length normalisation. */
  len: number;
  /** Lowercased title and aliases, for the whole-phrase boost. */
  phr: string[];
}

export interface Index {
  docs: DocMeta[];
  /** term -> flat [docIndex, weightedTf, docIndex, weightedTf, ...] */
  postings: Map<string, number[]>;
  avgLen: number;
}

export interface NoteLike {
  id: string;
  subject: string;
  unitId?: string;
  title: string;
  body?: string;
  keyFormulas?: string[];
  aliases?: string[];
  level?: string;
  topic?: string;
}
export interface QuestionLike {
  id: string;
  subject: string;
  unitId?: string;
  topic: string;
  exam?: string[];
  question: string;
  options?: (string | { key?: string; text: string })[];
  answer: string;
  solution?: string;
  /** "community" = imported PYQ with an unverified key: its solution is not shown or indexed. */
  trust?: string;
}

/** BM25F-lite field weights (term counts are multiplied by these before saturation). */
export const FIELD_WEIGHTS = { title: 4, alias: 3, topic: 2, formula: 2, body: 1, question: 2, solution: 1 };

const MAX_SNIPPET_CHARS = 900;
/** Concept notes carry a worked example and a misconception line, so they get more room than question snippets. */
export const NOTE_SNIPPET_CHARS = 1300;
const clip = (s: string, n = MAX_SNIPPET_CHARS): string => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export function noteSnippet(c: NoteLike): Snippet {
  // Formulas first: the snippet is clipped, and the formulas matter more than the tail of the prose.
  const formulas = c.keyFormulas?.length ? `Key formulas: ${c.keyFormulas.join("; ")}\n` : "";
  const level = c.level ? ` [${c.level}]` : "";
  return { id: c.id, kind: "concept", title: `${c.subject}: ${c.title}${level}`, text: clip(`${formulas}${c.body ?? ""}`, NOTE_SNIPPET_CHARS) };
}

function optText(o: string | { key?: string; text: string }): string {
  return typeof o === "string" ? o : o.text;
}

export function questionSnippet(q: QuestionLike): Snippet {
  const opts = q.options?.length ? `\nOptions: ${q.options.map((o, i) => `(${String.fromCharCode(65 + i)}) ${optText(o)}`).join(" ")}` : "";
  return {
    id: q.id,
    kind: "question",
    title: `${q.subject}: ${q.topic} (${(q.exam ?? []).join("/").toUpperCase()})`,
    text: clip(q.trust === "community" ? `Previous-year question (community-sourced, key unverified): ${q.question}${opts}\nAnswer key: ${q.answer}` : `Q: ${q.question}${opts}\nAnswer: ${q.answer}\nSolution: ${q.solution ?? ""}`),
  };
}

type Field = [text: string, weight: number];

export function buildIndexFromFields(items: { meta: Omit<DocMeta, "len">; fields: Field[] }[]): Index {
  const docs: DocMeta[] = [];
  const postings = new Map<string, number[]>();
  for (const it of items) {
    const tf = new Map<string, number>();
    let len = 0;
    for (const [text, w] of it.fields) {
      for (const t of analyze(text)) {
        tf.set(t, (tf.get(t) ?? 0) + w);
        len++;
      }
    }
    const di = docs.length;
    docs.push({ ...it.meta, len });
    for (const [t, f] of tf) {
      const p = postings.get(t);
      if (p) p.push(di, f);
      else postings.set(t, [di, f]);
    }
  }
  const avgLen = docs.length ? docs.reduce((s, d) => s + d.len, 0) / docs.length : 0;
  return { docs, postings, avgLen };
}

export function buildIndex(concepts: NoteLike[], questions: QuestionLike[]): Index {
  const items: Parameters<typeof buildIndexFromFields>[0] = [];
  const W = FIELD_WEIGHTS;
  const seen = new Set<string>();
  for (const c of concepts) {
    if (!c || !c.id || !c.title || seen.has(c.id)) continue;
    seen.add(c.id);
    items.push({
      meta: { snippet: noteSnippet(c), unitId: c.unitId, level: c.level, phr: [c.title, ...(c.aliases ?? [])].map((s) => s.toLowerCase().normalize("NFC")).filter((s) => s.length >= 4) },
      fields: [
        [c.title, W.title],
        [(c.aliases ?? []).join(" "), W.alias],
        [`${c.subject} ${c.unitId ?? ""} ${c.topic ?? ""}`, W.topic],
        [(c.keyFormulas ?? []).join(" "), W.formula],
        [c.body ?? "", W.body],
      ],
    });
  }
  for (const q of questions) {
    if (!q || !q.id || !q.question || seen.has(q.id)) continue;
    seen.add(q.id);
    items.push({
      meta: { snippet: questionSnippet(q), unitId: q.unitId, phr: [] },
      fields: [
        [`${q.topic} ${q.subject}`, W.topic],
        [`${q.question} ${(q.options ?? []).map(optText).join(" ")}`, W.question],
        [q.trust === "community" ? "" : (q.solution ?? ""), W.solution],
      ],
    });
  }
  return buildIndexFromFields(items);
}

/* ---- serialisation (content/index.json) ---- */

export interface SerializedIndex {
  v: 1;
  built: string;
  docs: DocMeta[];
  postings: Record<string, number[]>;
  avgLen: number;
}

export function serializeIndex(ix: Index, built = new Date().toISOString().slice(0, 10)): SerializedIndex {
  return { v: 1, built, docs: ix.docs, postings: Object.fromEntries(ix.postings), avgLen: ix.avgLen };
}

export function deserializeIndex(s: unknown): Index | null {
  const o = s as SerializedIndex | undefined;
  if (!o || o.v !== 1 || !Array.isArray(o.docs) || !o.postings || typeof o.postings !== "object") return null;
  return { docs: o.docs, postings: new Map(Object.entries(o.postings)), avgLen: o.avgLen };
}

/* ---- search ---- */

const K1 = 1.2;
const B = 0.75;
/** Concept notes in the dominant unit of the top three hits get this score multiplier. */
export const UNIT_BOOST = 1.25;
/** Query contains a note's whole title or an alias. */
export const PHRASE_BOOST = 1.4;

export type ConfidenceLevel = "high" | "medium" | "low" | "none";
export interface RetrievalConfidence {
  level: ConfidenceLevel;
  /** idf-weighted share of the query terms found in the best hit (unknown words count fully against it). */
  coverage: number;
  topScore: number;
}

const idfOf = (N: number, n: number) => Math.log(1 + (N - n + 0.5) / (n + 0.5));

export const CONFIDENCE_THRESHOLDS = { high: 0.7, medium: 0.4 } as const;

export function searchEx(index: Index, query: string, k = 4): { hits: Snippet[]; confidence: RetrievalConfidence } {
  const none: RetrievalConfidence = { level: "none", coverage: 0, topScore: 0 };
  const qTokens = [...new Set(analyze(query))];
  if (!qTokens.length || !index.docs.length) return { hits: [], confidence: none };
  const N = index.docs.length;
  const scores = new Map<number, number>();
  const matched = new Map<number, Set<string>>();
  let totalIdf = 0;
  const idfs = new Map<string, number>();
  for (const t of qTokens) {
    const p = index.postings.get(t);
    const n = p ? p.length / 2 : 0;
    const idf = idfOf(N, n);
    idfs.set(t, idf);
    totalIdf += idf;
    if (!p) continue;
    for (let i = 0; i < p.length; i += 2) {
      const di = p[i]!;
      const f = p[i + 1]!;
      const s = (idf * f * (K1 + 1)) / (f + K1 * (1 - B + (B * index.docs[di]!.len) / (index.avgLen || 1)));
      scores.set(di, (scores.get(di) ?? 0) + s);
      let m = matched.get(di);
      if (!m) matched.set(di, (m = new Set()));
      m.add(t);
    }
  }
  if (!scores.size) return { hits: [], confidence: none };
  const qText = query.toLowerCase().normalize("NFC");
  const scored: { di: number; score: number }[] = [];
  for (const [di, s0] of scores) {
    let s = s0;
    const d = index.docs[di]!;
    if (d.phr.length && d.phr.some((ph) => qText.includes(ph))) s *= PHRASE_BOOST;
    scored.push({ di, score: s });
  }
  scored.sort((a, b) => b.score - a.score || a.di - b.di);
  const kk = Math.max(0, k);
  const anchor = anchorUnit(index, scored);
  if (anchor) {
    for (const x of scored) if (index.docs[x.di]!.snippet.kind === "concept" && index.docs[x.di]!.unitId === anchor) x.score *= UNIT_BOOST;
    scored.sort((a, b) => b.score - a.score || a.di - b.di);
  }
  let top = scored.slice(0, kk);
  if (kk >= 2 && top.length === kk && !top.some((x) => index.docs[x.di]!.snippet.kind === "concept")) {
    const c =
      scored.find((x) => index.docs[x.di]!.snippet.kind === "concept" && (!anchor || index.docs[x.di]!.unitId === anchor)) ??
      (anchor
        ? (() => {
            const di = index.docs.findIndex((d) => d.snippet.kind === "concept" && d.unitId === anchor);
            return di >= 0 ? { di, score: (top[0]?.score ?? 1) * 0.3 } : undefined;
          })()
        : undefined);
    if (c) top = [...top.slice(0, kk - 1), c];
  }
  // Confidence: how much of the query the best CONCEPT-or-question hit explains.
  const best = scored[0]!;
  const m = matched.get(best.di);
  let got = 0;
  if (m) for (const t of m) got += idfs.get(t) ?? 0;
  const coverage = totalIdf ? got / totalIdf : 0;
  const level: ConfidenceLevel = coverage >= CONFIDENCE_THRESHOLDS.high ? "high" : coverage >= CONFIDENCE_THRESHOLDS.medium ? "medium" : "low";
  return {
    hits: top.map(({ di, score }) => ({ ...index.docs[di]!.snippet, score: Math.round(score * 1000) / 1000 })),
    confidence: { level, coverage: Math.round(coverage * 1000) / 1000, topScore: Math.round(best.score * 1000) / 1000 },
  };
}

export function search(index: Index, query: string, k = 4): Snippet[] {
  return searchEx(index, query, k).hits;
}

function anchorUnit(index: Index, scored: { di: number; score: number }[]): string | undefined {
  const w = new Map<string, number>();
  for (const x of scored.slice(0, 3)) {
    const u = index.docs[x.di]!.unitId;
    if (u) w.set(u, (w.get(u) ?? 0) + x.score);
  }
  let best: string | undefined;
  let bestW = 0;
  for (const [u, v] of w) if (v > bestW) [best, bestW] = [u, v];
  return best;
}

/* ---- query-language helpers ---- */

// Function words that are not English; "me", "se" and "formula" alone are ambiguous so they are left out.
const HINGLISH_STRONG = new Set("kya hai hain ka ki ke kaise kyun kyu batao bataiye samjhao samjhaiye mein hota hoti hote nikalo nikalna kitna kitni kitne karo karna dikhao matlab".split(" "));

/** True when the query is plain English (no non-Latin script and no Romanised-Hindi function words). */
export function isEnglishQuery(q: string): boolean {
  if (hasNonLatin(q)) return false;
  const toks = q.toLowerCase().match(/[a-z]+/g) ?? [];
  return !toks.some((t) => HINGLISH_STRONG.has(t));
}
