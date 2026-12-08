// Teacher store. Neon Postgres table `teachers` when DATABASE_URL is set; otherwise an in-memory store (docker / dev:
// created teachers last until the server restarts). Portraits are stored as small data URLs (the browser resizes them
// to at most 768 px before upload) and served by /api/teachers/[id]/portrait. Notes stay on the server.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { authSecret } from "../session-token";
import { analyze } from "./kb-index";
import { HOUSE_TEACHERS, houseTeacher } from "./house-teachers";
import { dbEnabled, sql, type Row } from "./db";
import type { ContextSnippet } from "../prompts";
import {
  BUILTIN_TEACHERS,
  CONSENT_VERSION,
  DEFAULT_TEACHER_ID,
  isTeacherId,
  teacherSlug,
  VIGYA_TEACHER,
  ANSWER_MODES,
  DEFAULT_ANSWER_MODE,
  PLANS,
  TRIAL_DAYS,
  type AnswerMode,
  type Plan,
  type Teacher,
  type TeacherInput,
  type TeacherPlan,
  type TeacherSettings,
} from "../teachers";

interface StoredTeacher extends Teacher {
  portraitData: string;
  notes: string;
  editKeyHash: string;
  /** The phone account that manages this teacher (lib/server/accounts.ts), besides whoever holds the edit key. */
  ownerAccountId?: string | null;
  /** Batch-only teachers: students need this code once (docs/TWIN_PLAN.md phase 6). Null: anyone with the link. */
  joinCode?: string | null;
  /** Owner and admin only (docs/PILOT.md). */
  planInfo?: TeacherPlan;
}

const NO_PLAN: TeacherPlan = { plan: null, trialEndsAt: null, price: null, paidUntil: null };

// One store per process: Next.js can load this module once per route bundle, so keep the Map on globalThis.
const memory: Map<string, StoredTeacher> = ((globalThis as { __tayyariTeachers?: Map<string, StoredTeacher> }).__tayyariTeachers ??= new Map());
const cache = new Map<string, { at: number; t: StoredTeacher | null }>();
const CACHE_MS = 60_000;

export function resetTeacherStoreForTests(): void {
  memory.clear();
  cache.clear();
  ready = null;
}

const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");
const autoList = () => process.env.TEACHERS_AUTO_LIST === "1";

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists teachers (
      id text primary key,
      name text not null,
      gender text not null,
      tagline text not null default '',
      subjects jsonb not null,
      style text not null default '',
      voice_id text not null,
      portrait text not null,
      mouth jsonb not null,
      eyes jsonb,
      notes text not null default '',
      edit_key_hash text not null,
      listed boolean not null default false,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`;
    // When and to which wording the teacher consented (likeness, voice, AI disclosure): lib/teachers.ts CONSENT_POINTS.
    await sql()`alter table teachers add column if not exists consent_at timestamptz, add column if not exists consent_version text`;
    await sql()`alter table teachers add column if not exists owner_account_id text`;
    await sql()`create index if not exists teachers_owner on teachers (owner_account_id)`;
    await sql()`alter table teachers add column if not exists join_code text`;
    // "self", or "permission:<name of the person who gave written permission>" (CONSENT_POINTS, version 2).
    await sql()`alter table teachers add column if not exists declaration text`;
    // Tutor pilot (docs/PILOT.md): { answerMode, hintsFirst } and { plan, trialEndsAt, price, paidUntil }.
    await sql()`alter table teachers add column if not exists settings jsonb`;
    await sql()`alter table teachers add column if not exists plan jsonb`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

function fromRow(r: Row): StoredTeacher {
  const id = String(r.id);
  return {
    id,
    name: String(r.name),
    gender: r.gender === "male" ? "male" : "female",
    tagline: String(r.tagline ?? ""),
    subjects: (r.subjects as Teacher["subjects"]) ?? [],
    style: String(r.style ?? ""),
    voiceId: String(r.voice_id),
    portrait: r.portrait ? portraitUrl(id, r.updated_at) : "",
    portraitData: String(r.portrait ?? ""),
    ...(r.portrait ? {} : { noPortrait: true }),
    ...settingsFrom(r.settings),
    planInfo: planFrom(r.plan),
    mouth: r.mouth as Teacher["mouth"],
    eyes: (r.eyes as Teacher["eyes"]) ?? undefined,
    notes: String(r.notes ?? ""),
    notesChars: String(r.notes ?? "").length,
    editKeyHash: String(r.edit_key_hash),
    ownerAccountId: r.owner_account_id ? String(r.owner_account_id) : null,
    joinCode: r.join_code ? String(r.join_code) : null,
    batchOnly: !!r.join_code,
    builtin: false,
    listed: !!r.listed || autoList(),
    createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : undefined,
  };
}

function settingsFrom(v: unknown): Partial<Pick<Teacher, "answerMode" | "hintsFirst">> {
  const o = (typeof v === "string" ? JSON.parse(v) : v) as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return {};
  return {
    ...(ANSWER_MODES.includes(o.answerMode as AnswerMode) ? { answerMode: o.answerMode as AnswerMode } : {}),
    ...(o.hintsFirst === true ? { hintsFirst: true } : {}),
  };
}

function planFrom(v: unknown): TeacherPlan {
  const o = (typeof v === "string" ? JSON.parse(v) : v) as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return NO_PLAN;
  return {
    plan: PLANS.includes(o.plan as Plan) ? (o.plan as Plan) : null,
    trialEndsAt: typeof o.trialEndsAt === "string" ? o.trialEndsAt : null,
    price: typeof o.price === "number" ? o.price : null,
    paidUntil: typeof o.paidUntil === "string" ? o.paidUntil : null,
  };
}

const portraitUrl = (id: string, version?: unknown) =>
  `/api/teachers/${id}/portrait${version ? `?v=${encodeURIComponent(new Date(version as string).getTime() || String(version))}` : ""}`;

/** Public view: never the notes, the portrait bytes or the key hash. */
export function publicTeacher(t: Teacher | StoredTeacher): Teacher {
  const { portraitData: _p, notes: _n, editKeyHash: _k, ownerAccountId: _o, joinCode: _j, planInfo: _pl, ...pub } = t as StoredTeacher;
  return { ...pub, ...(t as StoredTeacher).joinCode ? { batchOnly: true } : {} };
}

async function load(id: string): Promise<StoredTeacher | null> {
  const h = houseTeacher(id);
  if (h) return { ...h, portraitData: "", editKeyHash: "", notesChars: h.notes.length };
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.t;
  let t: StoredTeacher | null = null;
  if (dbEnabled()) {
    await ensureTable();
    const rows = await sql()`select * from teachers where id = ${id}`;
    t = rows[0] ? fromRow(rows[0]) : null;
  } else t = memory.get(id) ?? null;
  cache.set(id, { at: Date.now(), t });
  return t;
}

/** A teacher by id (built-in or created). Never throws: unknown ids and database errors give null. */
export async function getTeacher(id: string | undefined | null): Promise<Teacher | null> {
  if (!id || !isTeacherId(id)) return null;
  const b = BUILTIN_TEACHERS.find((t) => t.id === id);
  if (b) return b;
  try {
    const t = await load(id);
    return t ? publicTeacher(t) : null;
  } catch (e) {
    console.error("[teachers] load", (e as Error).message);
    return null;
  }
}

/** The teacher to use for a request: the id asked for, else Vigya. */
export async function resolveTeacher(id: string | undefined | null): Promise<Teacher> {
  return (await getTeacher(id)) ?? VIGYA_TEACHER;
}

export async function getPortrait(id: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  if (!isTeacherId(id)) return null;
  const t = await load(id).catch(() => null);
  if (!t) return null;
  const m = /^data:(image\/[a-z]+);base64,(.*)$/.exec(t.portraitData);
  if (!m) return null;
  return { bytes: new Uint8Array(Buffer.from(m[2]!, "base64")), type: m[1]! };
}

/** Built-ins, listed teachers, and any extra ids the device asks for (teachers it has opened by link or created). */
export async function listTeachers(extraIds: string[] = []): Promise<Teacher[]> {
  const out: Teacher[] = [...BUILTIN_TEACHERS, ...HOUSE_TEACHERS.map((h) => publicTeacher({ ...h, portraitData: "", editKeyHash: "", notesChars: h.notes.length }))];
  const ids = extraIds.filter(isTeacherId).filter((id) => !out.some((b) => b.id === id)).slice(0, 20);
  try {
    if (dbEnabled()) {
      await ensureTable();
      const rows = autoList()
        ? await sql()`select * from teachers order by created_at desc limit 50`
        : await sql()`select * from teachers where listed = true or id = any(${ids}) order by created_at desc limit 50`;
      for (const r of rows) {
        const t = fromRow(r);
        if (!t.joinCode || ids.includes(t.id)) out.push(publicTeacher(t));
      }
      if (!autoList()) {
        const seen = new Set(out.map((t) => t.id));
        for (const id of ids) if (!seen.has(id)) { const t = await getTeacher(id); if (t) out.push(t); }
      }
    } else {
      for (const t of [...memory.values()].reverse())
        if (ids.includes(t.id) || ((t.listed || autoList()) && !t.joinCode)) out.push(publicTeacher({ ...t, listed: t.listed || autoList() }));
    }
  } catch (e) {
    console.error("[teachers] list", (e as Error).message);
  }
  return out;
}

export async function createTeacher(input: TeacherInput, ownerAccountId: string | null = null): Promise<{ teacher: Teacher; editKey: string }> {
  const editKey = randomBytes(18).toString("base64url");
  const id = teacherSlug(input.name);
  const now = new Date().toISOString();
  const t: StoredTeacher = {
    id,
    name: input.name,
    gender: input.gender,
    tagline: input.tagline,
    subjects: input.subjects,
    style: input.style,
    voiceId: input.voiceId,
    portrait: input.portrait ? portraitUrl(id, now) : "",
    portraitData: input.portrait ?? "",
    ...(input.portrait ? {} : { noPortrait: true }),
    // Month 1 "training wheels" and a 30-day free trial for the whole batch (docs/PILOT.md).
    answerMode: DEFAULT_ANSWER_MODE,
    hintsFirst: true,
    planInfo: { plan: "trial", trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 86_400_000).toISOString(), price: null, paidUntil: null },
    mouth: input.mouth,
    eyes: input.eyes,
    notes: input.notes ?? "",
    notesChars: (input.notes ?? "").length,
    editKeyHash: hashKey(editKey),
    ownerAccountId,
    builtin: false,
    listed: autoList(),
    createdAt: now,
  };
  if (dbEnabled()) {
    await ensureTable();
    const declaration = input.declaration?.kind === "permission" ? `permission:${input.declaration.from}` : "self";
    await sql()`insert into teachers (id, name, gender, tagline, subjects, style, voice_id, portrait, mouth, eyes, notes, edit_key_hash, listed, created_at, updated_at, consent_at, consent_version, owner_account_id, declaration, settings, plan)
      values (${t.id}, ${t.name}, ${t.gender}, ${t.tagline}, ${JSON.stringify(t.subjects)}, ${t.style}, ${t.voiceId}, ${t.portraitData},
        ${JSON.stringify(t.mouth)}, ${t.eyes ? JSON.stringify(t.eyes) : null}, ${t.notes}, ${t.editKeyHash}, ${t.listed}, ${now}, ${now}, ${now}, ${CONSENT_VERSION}, ${ownerAccountId}, ${declaration},
        ${JSON.stringify({ answerMode: t.answerMode, hintsFirst: t.hintsFirst })}, ${JSON.stringify(t.planInfo)})`;
  } else memory.set(id, t);
  cache.delete(id);
  return { teacher: publicTeacher(t), editKey };
}

/**
 * May the caller manage this teacher? Yes with the right edit key (the private link), or when signed in to the
 * phone account that owns it (accountId: a verified teacher account, lib/server/teacher-auth.ts). Built-in and
 * house teachers cannot be edited through the API.
 */
export async function checkEditKey(id: string, key: string | null, accountId: string | null = null): Promise<StoredTeacher | null> {
  if ((!key && !accountId) || !isTeacherId(id) || BUILTIN_TEACHERS.some((b) => b.id === id) || houseTeacher(id)) return null;
  cache.delete(id);
  const t = await load(id);
  if (!t) return null;
  if (accountId && t.ownerAccountId === accountId) return t;
  if (!key) return null;
  const a = Buffer.from(hashKey(key));
  const b = Buffer.from(t.editKeyHash);
  return a.length === b.length && timingSafeEqual(a, b) ? t : null;
}

/**
 * Put a teacher on the caller's account (the caller proves ownership with the edit key). A teacher already on
 * another account stays there: "taken".
 */
export async function claimTeacher(id: string, key: string | null, accountId: string): Promise<"ok" | "bad_key" | "taken"> {
  const t = await checkEditKey(id, key);
  if (!t) return "bad_key";
  if (t.ownerAccountId && t.ownerAccountId !== accountId) return "taken";
  if (t.ownerAccountId === accountId) return "ok";
  if (dbEnabled()) await sql()`update teachers set owner_account_id = ${accountId} where id = ${id} and owner_account_id is null`;
  else memory.set(id, { ...t, ownerAccountId: accountId });
  cache.delete(id);
  return "ok";
}

/** The teachers a phone account manages, newest first. */
export async function teachersOwnedBy(accountId: string): Promise<Teacher[]> {
  if (dbEnabled()) {
    await ensureTable();
    const rows = await sql()`select id from teachers where owner_account_id = ${accountId} order by created_at desc limit 50`;
    const out: Teacher[] = [];
    for (const r of rows) {
      const t = await load(String(r.id));
      if (t) out.push(publicTeacher(t));
    }
    return out;
  }
  return [...memory.values()].filter((t) => t.ownerAccountId === accountId).reverse().map(publicTeacher);
}

/** A deleted account leaves its teachers, which stay manageable by their edit key. */
export async function releaseTeachers(accountId: string): Promise<void> {
  if (dbEnabled()) {
    await ensureTable();
    await sql()`update teachers set owner_account_id = null where owner_account_id = ${accountId}`;
  } else for (const [k, t] of memory) if (t.ownerAccountId === accountId) memory.set(k, { ...t, ownerAccountId: null });
  cache.clear();
}

/** Owner view: the public profile plus the notes text, for the edit screen. */
export async function ownerTeacher(id: string, key: string | null, accountId: string | null = null): Promise<(Teacher & { notes: string; joinCode: string | null; planInfo: TeacherPlan }) | null> {
  const t = await checkEditKey(id, key, accountId);
  return t ? { ...publicTeacher(t), notes: t.notes, joinCode: t.joinCode ?? null, planInfo: t.planInfo ?? NO_PLAN } : null;
}

/** The teacher changes their own settings (answer mode, hints first). */
export async function updateSettings(id: string, key: string | null, patch: Partial<TeacherSettings>, accountId: string | null = null): Promise<TeacherSettings | null> {
  const cur = await checkEditKey(id, key, accountId);
  if (!cur) return null;
  const next: TeacherSettings = { answerMode: patch.answerMode ?? cur.answerMode ?? "send", hintsFirst: patch.hintsFirst ?? !!cur.hintsFirst };
  if (dbEnabled()) await sql()`update teachers set settings = ${JSON.stringify(next)} where id = ${id}`;
  else memory.set(id, { ...cur, ...next });
  cache.delete(id);
  return next;
}

/** The admin records a plan (after a UPI payment, or to extend a trial). Payment itself happens outside the app. */
export async function setPlan(id: string, patch: Partial<TeacherPlan>): Promise<TeacherPlan | null> {
  const cur = await load(id).catch(() => null);
  if (!cur || cur.builtin || cur.house) return null;
  const next: TeacherPlan = { ...(cur.planInfo ?? NO_PLAN), ...patch };
  if (dbEnabled()) await sql()`update teachers set plan = ${JSON.stringify(next)} where id = ${id}`;
  else memory.set(id, { ...cur, planInfo: next });
  cache.delete(id);
  return next;
}

export async function updateTeacher(id: string, key: string | null, patch: Partial<TeacherInput>, accountId: string | null = null): Promise<Teacher | null> {
  const cur = await checkEditKey(id, key, accountId);
  if (!cur) return null;
  const now = new Date().toISOString();
  const next: StoredTeacher = {
    ...cur,
    ...(patch.name !== undefined && { name: patch.name }),
    ...(patch.gender !== undefined && { gender: patch.gender }),
    ...(patch.tagline !== undefined && { tagline: patch.tagline }),
    ...(patch.subjects !== undefined && { subjects: patch.subjects }),
    ...(patch.style !== undefined && { style: patch.style }),
    ...(patch.voiceId !== undefined && { voiceId: patch.voiceId }),
    ...(patch.mouth !== undefined && { mouth: patch.mouth }),
    ...(patch.eyes !== undefined && { eyes: patch.eyes }),
    ...(patch.portrait !== undefined && { portraitData: patch.portrait }),
    ...(patch.notes !== undefined && { notes: patch.notes, notesChars: patch.notes.length }),
  };
  next.portrait = next.portraitData ? portraitUrl(id, now) : "";
  if (next.portraitData) delete next.noPortrait;
  else next.noPortrait = true;
  if (dbEnabled()) {
    await sql()`update teachers set name = ${next.name}, gender = ${next.gender}, tagline = ${next.tagline}, subjects = ${JSON.stringify(next.subjects)},
      style = ${next.style}, voice_id = ${next.voiceId}, portrait = ${next.portraitData}, mouth = ${JSON.stringify(next.mouth)},
      eyes = ${next.eyes ? JSON.stringify(next.eyes) : null}, notes = ${next.notes}, updated_at = ${now} where id = ${id}`;
  } else memory.set(id, next);
  cache.delete(id);
  notesIndex.delete(id);
  return publicTeacher(next);
}

export async function deleteTeacher(id: string, key: string | null, accountId: string | null = null): Promise<boolean> {
  const cur = await checkEditKey(id, key, accountId);
  if (!cur) return false;
  if (dbEnabled()) await sql()`delete from teachers where id = ${id}`;
  else memory.delete(id);
  cache.delete(id);
  notesIndex.delete(id);
  // Everything the twin learned goes with it.
  const { deleteAllCards } = await import("./teacher-knowledge");
  const { deleteInterview } = await import("./twin-interview");
  await deleteAllCards(id).catch((e) => console.error("[teachers] cards not deleted:", (e as Error).message));
  await deleteInterview(id).catch((e) => console.error("[teachers] interview not deleted:", (e as Error).message));
  const { deleteTeacherThreads } = await import("./teacher-inbox");
  await deleteTeacherThreads(id).catch((e) => console.error("[teachers] inbox not deleted:", (e as Error).message));
  const { deleteTeacherStudentNotes } = await import("./student-memory");
  await deleteTeacherStudentNotes(id).catch((e) => console.error("[teachers] student notes not deleted:", (e as Error).message));
  const { deleteMeterFor } = await import("./cost-meter");
  await deleteMeterFor({ teacherId: id }).catch((e) => console.error("[teachers] usage not deleted:", (e as Error).message));
  return true;
}

/** Admin: every created teacher, newest first, with the real stored `listed` flag (not TEACHERS_AUTO_LIST). */
export async function allTeachersForAdmin(): Promise<(Teacher & { approved: boolean; planInfo: TeacherPlan })[]> {
  if (dbEnabled()) {
    await ensureTable();
    // The portrait column only as "has one" (the bytes stay in the database).
    const rows = await sql()`select id, name, gender, tagline, subjects, style, voice_id, mouth, eyes, listed, created_at, updated_at, settings, plan,
      length(notes) as notes_len, case when portrait = '' then '' else 'x' end as portrait, '' as notes, '' as edit_key_hash from teachers order by created_at desc limit 200`;
    return rows.map((r) => {
      const t = fromRow(r);
      return { ...publicTeacher({ ...t, notesChars: Number(r.notes_len ?? 0) }), approved: !!r.listed, planInfo: t.planInfo ?? NO_PLAN };
    });
  }
  return [...memory.values()].reverse().map((t) => ({ ...publicTeacher(t), approved: t.listed, planInfo: t.planInfo ?? NO_PLAN }));
}

/** Admin: show or hide a teacher in the public list. */
export async function setListed(id: string, listed: boolean): Promise<boolean> {
  if (!isTeacherId(id)) return false;
  if (dbEnabled()) {
    await ensureTable();
    const rows = await sql()`update teachers set listed = ${listed} where id = ${id} returning id`;
    cache.delete(id);
    return rows.length > 0;
  }
  const t = memory.get(id);
  if (!t) return false;
  t.listed = listed;
  cache.delete(id);
  return true;
}

/* ------------------------------------------------------------------------------------------ *
 * The teacher's own notes: split into chunks and searched with BM25 at request time.
 * ------------------------------------------------------------------------------------------ */

interface Chunk { title: string; text: string; terms: Map<string, number>; len: number }
interface NotesIndex { chunks: Chunk[]; df: Map<string, number>; avgLen: number; at: number }
const notesIndex = new Map<string, NotesIndex>();

/** Split notes into chunks of about `size` characters, on paragraph boundaries; a heading line starts a new chunk. */
export function chunkNotes(notes: string, size = 900): { title: string; text: string }[] {
  const paras = notes.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out: { title: string; text: string }[] = [];
  let cur = "";
  let title = "";
  const push = () => {
    if (cur.trim()) out.push({ title: title || cur.trim().split("\n")[0]!.slice(0, 80), text: cur.trim() });
    cur = "";
  };
  for (const p of paras) {
    // A Markdown heading, or a short single line with no sentence ending ("Projectile motion", "Unit 3: Optics").
    const first = p.split("\n")[0]!;
    const isHeading = /^#{1,6}\s+/.test(first) || (!p.includes("\n") && p.length <= 60 && /^[\p{Lu}\p{N}]/u.test(p) && !/[.?!।,;=]/.test(p.slice(-1)));
    const heading = isHeading ? first.replace(/^#+\s*/, "").replace(/:$/, "") : null;
    if (heading && cur) push();
    if (heading) title = heading;
    if (cur.length + p.length > size && cur) push();
    cur += (cur ? "\n\n" : "") + p;
  }
  push();
  return out;
}

function buildNotesIndex(notes: string): NotesIndex {
  const chunks: Chunk[] = chunkNotes(notes).map((c) => {
    const toks = analyze(`${c.title} ${c.text}`);
    const terms = new Map<string, number>();
    for (const t of toks) terms.set(t, (terms.get(t) ?? 0) + 1);
    return { ...c, terms, len: toks.length };
  });
  const df = new Map<string, number>();
  for (const c of chunks) for (const t of c.terms.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const avgLen = chunks.reduce((a, c) => a + c.len, 0) / Math.max(1, chunks.length);
  return { chunks, df, avgLen, at: Date.now() };
}

export function searchNotes(notes: string, query: string, k = 2, index?: NotesIndex): ContextSnippet[] {
  const idx = index ?? buildNotesIndex(notes);
  const q = [...new Set(analyze(query))];
  if (!q.length || !idx.chunks.length) return [];
  const N = idx.chunks.length;
  const scored = idx.chunks
    .map((c, i) => {
      let s = 0;
      let hits = 0;
      for (const t of q) {
        const tf = c.terms.get(t);
        if (!tf) continue;
        hits++;
        const idf = Math.log(1 + (N - (idx.df.get(t) ?? 0) + 0.5) / ((idx.df.get(t) ?? 0) + 0.5));
        s += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * c.len) / idx.avgLen));
      }
      return { c, i, s, hits };
    })
    // A note counts (and gets cited) only on real overlap: two or more query terms, or one very specific term.
    // One shared common word ("test", "chapter") must not make an answer look grounded in the teacher's notes.
    .filter((x) => x.s > 0.5 && (x.hits >= 2 || x.s > 2.5))
    .sort((a, b) => b.s - a.s)
    .slice(0, k);
  return scored.map(({ c, i, s }) => ({ id: `teacher-note-${i}`, kind: "concept", title: `Teacher's own note: ${c.title}`, text: c.text, score: s }));
}

/** The best chunks of a teacher's own notes for a query (empty for Vigya or teachers without notes). Never throws. */
export async function teacherNotesFor(teacherId: string, query: string, k = 2): Promise<ContextSnippet[]> {
  if (teacherId === DEFAULT_TEACHER_ID) return [];
  try {
    const t = await load(teacherId);
    if (!t?.notes.trim()) return [];
    let idx = notesIndex.get(teacherId);
    if (!idx || Date.now() - idx.at > 10 * 60_000) {
      idx = buildNotesIndex(t.notes);
      notesIndex.set(teacherId, idx);
    }
    return searchNotes(t.notes, query, k, idx);
  } catch {
    return [];
  }
}

/** The teacher a request is for: `?teacher=` (or an explicit id from the body) first, then the tayyari_teacher cookie. */
export function requestTeacherId(req: Request, explicit?: unknown): string | null {
  if (isTeacherId(explicit)) return explicit;
  try {
    const q = new URL(req.url).searchParams.get("teacher");
    if (isTeacherId(q)) return q;
  } catch {
    /* relative URL in tests */
  }
  const m = /(?:^|;\s*)tayyari_teacher=([^;]+)/.exec(req.headers.get("cookie") ?? "");
  const c = m ? decodeURIComponent(m[1]!) : null;
  return isTeacherId(c) ? c : null;
}

/** The teacher's raw notes text (server only: for turning notes into knowledge cards). */
export async function teacherNotesText(id: string): Promise<string> {
  if (!isTeacherId(id)) return "";
  return (await load(id).catch(() => null))?.notes ?? "";
}

/* ------------------------------------------------------------------------------------------ *
 * Batch-only teachers (docs/TWIN_PLAN.md phase 6): a 6-character join code, entered once per device.
 * ------------------------------------------------------------------------------------------ */

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newJoinCode = () => Array.from(randomBytes(6), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
export const batchCookie = (id: string) => `br_b_${id}`;

/** Turn batch-only on (a new code; old joins stop working) or off. Returns the code, or null when open. */
export async function setBatchOnly(id: string, key: string | null, on: boolean, accountId: string | null = null): Promise<{ joinCode: string | null } | null> {
  const cur = await checkEditKey(id, key, accountId);
  if (!cur) return null;
  const code = on ? newJoinCode() : null;
  if (dbEnabled()) await sql()`update teachers set join_code = ${code} where id = ${id}`;
  else memory.set(id, { ...cur, joinCode: code, batchOnly: !!code });
  cache.delete(id);
  return { joinCode: code };
}

/** The proof a device joined: an HMAC of the teacher, the current code and the teacher's key hash (server secrets). */
function joinProof(t: StoredTeacher, code: string): string {
  return createHmac("sha256", `${authSecret() ?? ""}|${t.editKeyHash}`).update(`${t.id}:${code}`).digest("base64url").slice(0, 32);
}

/** Check a join code; on success, the cookie value to store. */
export async function joinBatch(id: string, code: string): Promise<string | null> {
  if (!isTeacherId(id)) return null;
  const t = await load(id).catch(() => null);
  if (!t?.joinCode) return null;
  const given = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const a = Buffer.from(given);
  const b = Buffer.from(t.joinCode);
  return a.length === b.length && timingSafeEqual(a, b) ? joinProof(t, t.joinCode) : null;
}

/** Has this browser joined the teacher's batch (or is the teacher open to all)? From the Cookie header. */
export async function hasJoined(id: string, cookieHeader: string | null): Promise<boolean> {
  const t = await load(id).catch(() => null);
  if (!t?.joinCode) return true;
  const m = new RegExp(`(?:^|;\\s*)${batchCookie(id)}=([^;]+)`).exec(cookieHeader ?? "");
  return !!m && m[1] === joinProof(t, t.joinCode);
}

/** May this request use the teacher? Open teachers: yes. Batch-only: the join cookie, or the owner (key or account). */
export async function batchAllowed(req: Request, id: string, accountId: string | null = null): Promise<boolean> {
  if (await hasJoined(id, req.headers.get("cookie"))) return true;
  return !!(await checkEditKey(id, req.headers.get("x-edit-key"), accountId));
}
