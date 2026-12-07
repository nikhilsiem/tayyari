// A teacher's knowledge cards (docs/TWIN_PLAN.md, phase 1): small pieces of how *this* teacher teaches, linked by
// topic. Searched before the raw notes; corrections and the teacher's own replies to students rank highest; style
// and rule cards are always in the prompt. Neon table teacher_knowledge, or memory when there is no database.
import { analyze } from "./kb-index";
import { dbEnabled, sql, type Row } from "./db";
import type { ContextSnippet } from "../prompts";
import { CARD_KIND_LABEL, CARD_LIMITS, cleanCard, isCardKind, type CardInput, type CardSource, type KnowledgeCard } from "../twin";

/** How much a match counts, by where the card came from. */
const WEIGHT: Record<CardSource, number> = { correction: 2, reply: 2, interview: 1.5, manual: 1.5, approved: 1.3, notes: 1 };
const ALWAYS = new Set(["style", "boundary"]);

interface MemCard extends KnowledgeCard {
  teacherId: string;
  /** Where the card was made from ("interview:talk", "notes", "answer:12"), so redoing that step replaces its cards. */
  ref: string;
}
const g = globalThis as { __brightorCards?: MemCard[]; __brightorCardSeq?: number };
const mem: MemCard[] = (g.__brightorCards ??= []);

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists teacher_knowledge (
      id bigserial primary key,
      teacher_id text not null,
      kind text not null,
      topic text not null default '',
      question text not null default '',
      body text not null,
      source text not null default 'manual',
      ref text not null default '',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`;
    await sql()`create index if not exists teacher_knowledge_teacher on teacher_knowledge (teacher_id)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export function resetKnowledgeForTests(): void {
  mem.length = 0;
  ready = null;
  index.clear();
}

const fromRow = (r: Row): KnowledgeCard => ({
  id: String(r.id),
  kind: isCardKind(r.kind) ? r.kind : "fact",
  topic: String(r.topic ?? ""),
  question: String(r.question ?? ""),
  body: String(r.body ?? ""),
  source: (String(r.source ?? "manual") as CardSource) ?? "manual",
  createdAt: new Date(r.created_at as string).toISOString(),
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

/** Every card of a teacher, newest first. */
export async function listCards(teacherId: string): Promise<KnowledgeCard[]> {
  if (!dbEnabled())
    return mem
      .filter((c) => c.teacherId === teacherId)
      .slice()
      .reverse()
      .map(({ teacherId: _t, ref: _r, ...c }) => c);
  await ensureTable();
  const rows = await sql()`select * from teacher_knowledge where teacher_id = ${teacherId} order by id desc limit ${CARD_LIMITS.perTeacher}`;
  return rows.map(fromRow);
}

/** Add cards (already cleaned with cleanCard). Returns the stored cards. Stops at the per-teacher limit. */
export async function addCards(teacherId: string, cards: CardInput[], ref = ""): Promise<KnowledgeCard[]> {
  const clean = cards.map((c) => cleanCard(c, c.source)).filter((c): c is CardInput => !!c);
  if (!clean.length) return [];
  index.delete(teacherId);
  const now = new Date().toISOString();
  if (!dbEnabled()) {
    const room = CARD_LIMITS.perTeacher - mem.filter((c) => c.teacherId === teacherId).length;
    const out = clean.slice(0, Math.max(0, room)).map((c) => {
      const card: MemCard = { teacherId, ref, id: String((g.__brightorCardSeq = (g.__brightorCardSeq ?? 0) + 1)), kind: c.kind, topic: c.topic, question: c.question ?? "", body: c.body, source: c.source ?? "manual", createdAt: now, updatedAt: now };
      mem.push(card);
      return card;
    });
    return out.map(({ teacherId: _t, ref: _r, ...c }) => c);
  }
  await ensureTable();
  const [{ n }] = (await sql()`select count(*)::int as n from teacher_knowledge where teacher_id = ${teacherId}`) as [{ n: number }];
  const room = CARD_LIMITS.perTeacher - Number(n ?? 0);
  const out: KnowledgeCard[] = [];
  for (const c of clean.slice(0, Math.max(0, room))) {
    const rows = await sql()`insert into teacher_knowledge (teacher_id, kind, topic, question, body, source, ref)
      values (${teacherId}, ${c.kind}, ${c.topic}, ${c.question ?? ""}, ${c.body}, ${c.source ?? "manual"}, ${ref}) returning *`;
    if (rows[0]) out.push(fromRow(rows[0]));
  }
  return out;
}

export async function updateCard(teacherId: string, id: string, patch: Partial<CardInput>): Promise<KnowledgeCard | null> {
  index.delete(teacherId);
  const cur = (await listCards(teacherId)).find((c) => c.id === id);
  if (!cur) return null;
  const next = cleanCard({ ...cur, ...patch }, cur.source);
  if (!next) return null;
  if (!dbEnabled()) {
    const m = mem.find((c) => c.teacherId === teacherId && c.id === id)!;
    Object.assign(m, { kind: next.kind, topic: next.topic, question: next.question ?? "", body: next.body, updatedAt: new Date().toISOString() });
    const { teacherId: _t, ref: _r, ...c } = m;
    return c;
  }
  const rows = await sql()`update teacher_knowledge set kind = ${next.kind}, topic = ${next.topic}, question = ${next.question ?? ""}, body = ${next.body}, updated_at = now()
    where teacher_id = ${teacherId} and id = ${Number(id) || 0} returning *`;
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function deleteCard(teacherId: string, id: string): Promise<boolean> {
  index.delete(teacherId);
  if (!dbEnabled()) {
    const i = mem.findIndex((c) => c.teacherId === teacherId && c.id === id);
    if (i >= 0) mem.splice(i, 1);
    return i >= 0;
  }
  await ensureTable();
  const rows = await sql()`delete from teacher_knowledge where teacher_id = ${teacherId} and id = ${Number(id) || 0} returning id`;
  return rows.length > 0;
}

/** Remove the cards made from one source step (`ref` exactly, or every ref starting with `prefix*`). */
export async function deleteCardsByRef(teacherId: string, ref: string): Promise<void> {
  index.delete(teacherId);
  const prefix = ref.endsWith("*") ? ref.slice(0, -1) : null;
  if (!dbEnabled()) {
    for (let i = mem.length - 1; i >= 0; i--) {
      const c = mem[i]!;
      if (c.teacherId === teacherId && (prefix !== null ? c.ref.startsWith(prefix) : c.ref === ref)) mem.splice(i, 1);
    }
    return;
  }
  await ensureTable();
  if (prefix !== null) await sql()`delete from teacher_knowledge where teacher_id = ${teacherId} and starts_with(ref, ${prefix})`;
  else await sql()`delete from teacher_knowledge where teacher_id = ${teacherId} and ref = ${ref}`;
}

/** When the teacher is deleted. */
export async function deleteAllCards(teacherId: string): Promise<void> {
  index.delete(teacherId);
  if (!dbEnabled()) {
    for (let i = mem.length - 1; i >= 0; i--) if (mem[i]!.teacherId === teacherId) mem.splice(i, 1);
    return;
  }
  await ensureTable();
  await sql()`delete from teacher_knowledge where teacher_id = ${teacherId}`;
}

/* ------------------------------------------------------------------------------------------ *
 * Search: BM25 over topic (counted twice) + question + body, times the source weight, then one step along the topic.
 * ------------------------------------------------------------------------------------------ */

interface Entry {
  card: KnowledgeCard;
  terms: Map<string, number>;
  len: number;
}
interface CardIndex {
  entries: Entry[];
  df: Map<string, number>;
  avgLen: number;
  style: string;
  rules: string;
  at: number;
}
const index = new Map<string, CardIndex>();

const topicKey = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function buildCardIndex(cards: KnowledgeCard[]): CardIndex {
  const entries: Entry[] = cards
    .filter((c) => !ALWAYS.has(c.kind))
    .map((card) => {
      const toks = analyze(`${card.topic} ${card.topic} ${card.question} ${card.body}`);
      const terms = new Map<string, number>();
      for (const t of toks) terms.set(t, (terms.get(t) ?? 0) + 1);
      return { card, terms, len: toks.length };
    });
  const df = new Map<string, number>();
  for (const e of entries) for (const t of e.terms.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const join = (kind: string, cap: number) => {
    let out = "";
    // Oldest first, so the teacher's first words set the tone; later cards add to them.
    for (const c of cards.filter((x) => x.kind === kind).reverse()) {
      const line = `- ${c.body.replace(/\s+/g, " ").trim()}\n`;
      if (out.length + line.length > cap) break;
      out += line;
    }
    return out.trim();
  };
  return { entries, df, avgLen: entries.reduce((a, e) => a + e.len, 0) / Math.max(1, entries.length), style: join("style", 900), rules: join("boundary", 700), at: Date.now() };
}

/** How a card appears as reference material. The "Teacher's own note: " prefix makes it citable (lib/prompts.ts). */
export function cardSnippet(c: KnowledgeCard, score?: number): ContextSnippet {
  const label = c.source === "correction" || c.source === "reply" ? "my answer to a student" : CARD_KIND_LABEL[c.kind].toLowerCase();
  const title = `Teacher's own note: ${c.topic || c.question.slice(0, 60) || CARD_KIND_LABEL[c.kind]} (${label})`;
  const text = c.question ? `Student asked: ${c.question}\n${c.body}` : c.body;
  return { id: `teacher-card-${c.id}`, kind: "concept", title, text, score };
}

export function searchCards(idx: CardIndex, query: string, k = 2): ContextSnippet[] {
  const q = [...new Set(analyze(query))];
  if (!q.length || !idx.entries.length) return [];
  const N = idx.entries.length;
  const scored = idx.entries
    .map((e) => {
      let s = 0;
      let hits = 0;
      for (const t of q) {
        const tf = e.terms.get(t);
        if (!tf) continue;
        hits++;
        const d = idx.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - d + 0.5) / (d + 0.5));
        s += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * e.len) / idx.avgLen));
      }
      return { e, s: s * WEIGHT[e.card.source], raw: s, hits };
    })
    // Same bar as the notes: real overlap, not one shared common word.
    .filter((x) => x.raw > 0.5 && (x.hits >= 2 || x.raw > 2.5))
    .sort((a, b) => b.s - a.s);
  const picked = scored.slice(0, k).map((x) => x.e.card);
  // One step along the topic: the best hit's topic brings a card of another kind (its common mistake, an example).
  const top = picked[0];
  if (top?.topic) {
    const key = topicKey(top.topic);
    const have = new Set(picked.map((c) => c.id));
    const kinds = new Set(picked.filter((c) => topicKey(c.topic) === key).map((c) => c.kind));
    const order = ["mistake", "example", "method", "fact", "opinion", "qa"];
    const sibling = idx.entries
      .map((e) => e.card)
      .filter((c) => !have.has(c.id) && topicKey(c.topic) === key && !kinds.has(c.kind))
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
    if (sibling) picked.push(sibling);
  }
  const score = new Map(scored.map((x) => [x.e.card.id, x.s]));
  return picked.map((c) => cardSnippet(c, score.get(c.id)));
}

export interface TwinContext {
  snippets: ContextSnippet[];
  /** How the teacher talks (style cards), for every answer. */
  style: string;
  /** The teacher's rules (boundary cards), for every answer. */
  rules: string;
}

const EMPTY: TwinContext = { snippets: [], style: "", rules: "" };

/** The teacher's cards for a question. Never throws; an empty result when there are none. */
export async function twinContext(teacherId: string, query: string, k = 2): Promise<TwinContext> {
  try {
    let idx = index.get(teacherId);
    if (!idx || Date.now() - idx.at > 5 * 60_000) {
      idx = buildCardIndex(await listCards(teacherId));
      index.set(teacherId, idx);
    }
    if (!idx.entries.length && !idx.style && !idx.rules) return EMPTY;
    return { snippets: searchCards(idx, query, k), style: idx.style, rules: idx.rules };
  } catch (e) {
    console.warn("[knowledge]", (e as Error).message);
    return EMPTY;
  }
}
