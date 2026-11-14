// Teachers and their notes, in Neon. Tables are created on first use (create if not exists).
import { createHash, randomBytes } from "node:crypto";
import { dbEnabled, sql, type Row } from "@/lib/server/db";
import { STATUSES, type KnowledgeSnippet, type Teacher, type TeacherStatus } from "./types";
import { DEFAULT_VOICE, genderOf, isVoice } from "./voices";

let ensured = false;
async function ensure(): Promise<void> {
  if (ensured) return;
  const q = sql();
  await q`create table if not exists teachers (
    id text primary key, slug text unique not null, name text not null, tagline text not null default '',
    subjects text not null default '', style text not null default '', status text not null default 'draft',
    invite_hash text not null, email text, created_at timestamptz not null default now())`;
  await q`alter table teachers add column if not exists voice text not null default 'Vasudha'`;
  await q`alter table teachers add column if not exists photo text`;
  await q`create table if not exists teacher_notes (
    id bigserial primary key, teacher_id text not null, title text not null, body text not null,
    tokens text[] not null default '{}', source text not null default 'typed', created_at timestamptz not null default now())`;
  await q`create index if not exists teacher_notes_teacher on teacher_notes (teacher_id)`;
  await q`create index if not exists teacher_notes_tokens on teacher_notes using gin (tokens)`;
  ensured = true;
}

export const storeEnabled = dbEnabled;

const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newId(): string {
  const b = randomBytes(8);
  return "T-" + Array.from(b, (x) => ALNUM[x % ALNUM.length]).join("");
}
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export function slugify(name: string): string {
  const s = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
  return s || "teacher";
}

function toTeacher(r: Row): Teacher {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    tagline: String(r.tagline ?? ""),
    subjects: String(r.subjects ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    style: String(r.style ?? ""),
    voice: isVoice(r.voice) ? r.voice : DEFAULT_VOICE,
    gender: genderOf(isVoice(r.voice) ? r.voice : DEFAULT_VOICE),
    hasPhoto: r.has_photo === true,
    status: (STATUSES as readonly string[]).includes(String(r.status)) ? (r.status as TeacherStatus) : "draft",
    builtIn: false,
  };
}

/** Admin creates a teacher; the returned invite token is shown once (only its hash is stored). */
export async function createTeacher(input: { name: string; subjects?: string[]; tagline?: string }): Promise<{ teacher: Teacher; inviteToken: string }> {
  await ensure();
  const id = newId();
  const token = randomBytes(24).toString("base64url");
  const slug = `${slugify(input.name)}-${id.slice(2, 6).toLowerCase()}`;
  const rows = await sql()`insert into teachers (id, slug, name, tagline, subjects, invite_hash)
    values (${id}, ${slug}, ${input.name.slice(0, 80)}, ${(input.tagline ?? "").slice(0, 160)}, ${(input.subjects ?? []).join(",").slice(0, 200)}, ${hash(token)}) returning id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo`;
  return { teacher: toTeacher(rows[0]!), inviteToken: token };
}

export async function teacherByInvite(token: string): Promise<Teacher | null> {
  if (!token || token.length < 16 || token.length > 80) return null;
  await ensure();
  const rows = await sql()`select id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo from teachers where invite_hash = ${hash(token)}`;
  return rows[0] ? toTeacher(rows[0]) : null;
}

export async function teacherById(id: string): Promise<Teacher | null> {
  await ensure();
  const rows = await sql()`select id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo from teachers where id = ${id}`;
  return rows[0] ? toTeacher(rows[0]) : null;
}

export async function listTeachers(onlyLive = false): Promise<Teacher[]> {
  await ensure();
  const rows = onlyLive
    ? await sql()`select id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo from teachers where status = 'live' order by created_at`
    : await sql()`select id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo from teachers order by created_at desc`;
  return rows.map(toTeacher);
}

export async function updateProfile(id: string, p: { name?: string; tagline?: string; subjects?: string[]; style?: string; voice?: string }): Promise<Teacher | null> {
  await ensure();
  const cur = await teacherById(id);
  if (!cur) return null;
  const name = (p.name ?? cur.name).trim().slice(0, 80) || cur.name;
  const rows = await sql()`update teachers set name = ${name}, tagline = ${(p.tagline ?? cur.tagline).slice(0, 160)},
    subjects = ${(p.subjects ?? cur.subjects).join(",").slice(0, 200)}, style = ${(p.style ?? cur.style).slice(0, 1200)}, voice = ${isVoice(p.voice) ? p.voice : cur.voice} where id = ${id} returning id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo`;
  return rows[0] ? toTeacher(rows[0]) : null;
}

export async function setStatus(id: string, status: TeacherStatus): Promise<Teacher | null> {
  await ensure();
  const rows = await sql()`update teachers set status = ${status} where id = ${id} returning id, slug, name, tagline, subjects, style, status, voice, (photo is not null) as has_photo`;
  return rows[0] ? toTeacher(rows[0]) : null;
}

export interface NoteRow { id: number; title: string; source: string; words: number; createdAt: string }

export async function addNotes(teacherId: string, notes: { title: string; body: string }[], source: string): Promise<number> {
  await ensure();
  let n = 0;
  for (const x of notes) {
    await sql()`insert into teacher_notes (teacher_id, title, body, tokens, source)
      values (${teacherId}, ${x.title.slice(0, 160)}, ${x.body}, string_to_array(${noteTokens(x.title + " " + x.body).join(" ")}, ' '), ${source.slice(0, 120)})`;
    n++;
  }
  return n;
}

export async function listNotes(teacherId: string): Promise<NoteRow[]> {
  await ensure();
  const rows = await sql()`select id, title, source, array_length(regexp_split_to_array(body, '\s+'), 1) as words, created_at from teacher_notes where teacher_id = ${teacherId} order by id desc limit 300`;
  return rows.map((r) => ({ id: Number(r.id), title: String(r.title), source: String(r.source), words: Number(r.words ?? 0), createdAt: String(r.created_at) }));
}

export async function countNotes(teacherId: string): Promise<number> {
  await ensure();
  const rows = await sql()`select count(*)::int as n from teacher_notes where teacher_id = ${teacherId}`;
  return Number(rows[0]?.n ?? 0);
}

export async function deleteNote(teacherId: string, noteId: number): Promise<boolean> {
  await ensure();
  const rows = await sql()`delete from teacher_notes where teacher_id = ${teacherId} and id = ${noteId} returning id`;
  return rows.length > 0;
}

// Search is on tokens we cut ourselves (letters, combining marks and digits of any script), not on Postgres's text
// parser, which can split Indic words at vowel signs. A note matches when it shares words with the question.
const STOP = new Set("is of in on at to as an it be by or if so do we he me my no up us am the and for are was were with that this from have has had what when where which who how why you your about into than then them they their there not but can could would should will shall does did done its just also any all one two more most some such only very".split(" ").concat("का की के है हैं में से और को पर ने यह वह तो भी कि क्या कैसे कौन जो था थी थे हो".split(" ")));

export function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,}/gu) ?? [];
}
export function noteTokens(text: string): string[] {
  return [...new Set(wordsOf(text).filter((w) => !STOP.has(w)))].slice(0, 3000);
}
/** The distinct content words of a question (at most 14). */
export function queryTokens(query: string): string[] {
  return noteTokens(query).slice(0, 14);
}

export async function searchNotes(teacherId: string, query: string, k = 4): Promise<KnowledgeSnippet[]> {
  const toks = queryTokens(query);
  if (!toks.length) return [];
  await ensure();
  const joined = toks.join(" ");
  const rows = await sql()`select id, title, body,
      cardinality(array(select unnest(tokens) intersect select unnest(string_to_array(${joined}, ' ')))) as score
    from teacher_notes where teacher_id = ${teacherId} and tokens && string_to_array(${joined}, ' ')
    order by score desc, id desc limit ${k}`;
  return rows.map((r) => ({ id: `n${r.id}`, kind: "note", title: String(r.title), text: String(r.body).slice(0, 2400), score: Number(r.score) / toks.length }));
}

/** Store a profile photo (base64 JPEG, already resized by the browser) or clear it with null. */
export async function setPhoto(id: string, base64: string | null): Promise<void> {
  await ensure();
  await sql()`update teachers set photo = ${base64} where id = ${id}`;
}

export async function getPhoto(id: string): Promise<Buffer | null> {
  await ensure();
  const rows = await sql()`select photo from teachers where id = ${id}`;
  const b = rows[0]?.photo;
  return typeof b === "string" ? Buffer.from(b, "base64") : null;
}
