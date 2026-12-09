// What a teacher sees about their AI teacher: how many students, how many questions, which topics, in which languages,
// and the questions it could not ground in notes (where the teacher should add notes or teach next).
// Neon table `teacher_events` when DATABASE_URL is set, otherwise an in-memory list (docker / dev).
// Privacy: no names, no answers. The student is an anonymous hash of the device id; the question is kept to 240 characters.
import { createHash } from "node:crypto";
import { dbEnabled, sql, type Row } from "./db";

export interface TeacherEvent {
  teacherId: string;
  student: string;
  mode: "text" | "voice";
  language: string;
  question: string;
  topic: string;
  confidence: "high" | "medium" | "low" | "none";
  /** One of the teacher's own notes was used. */
  ownNote: boolean;
  at?: string;
}

export interface TeacherStats {
  days: number;
  students: number;
  questions: number;
  voiceShare: number;
  perDay: { day: string; questions: number }[];
  languages: { language: string; questions: number }[];
  topics: { topic: string; questions: number }[];
  /** Questions answered with no or weak matching notes, newest first. */
  gaps: { question: string; language: string; at: string }[];
  /** Share of questions where the teacher's own notes were used. */
  ownNoteShare: number;
  /** One row per (anonymous) student, most recently active first. */
  perStudent: StudentRow[];
}

/** A study session: questions with less than SESSION_GAP_MS between them. */
export interface SessionSummary {
  start: string;
  minutes: number;
  questions: number;
  voice: number;
  topics: string[];
  /** Questions in this session the notes could not answer well. */
  unanswered: number;
}

export interface StudentRow {
  /** Short anonymous label, stable per student and teacher ("A3F9"). */
  label: string;
  questions: number;
  lastAt: string;
  topics: string[];
  /** Topics asked 3+ times, or 2+ times without a good note: where to help this student. */
  weak: string[];
  sessions: SessionSummary[];
}

function groupBy<T>(xs: T[], key: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of xs) {
    const k = key(x);
    const a = m.get(k);
    if (a) a.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export const SESSION_GAP_MS = 30 * 60_000;

/** Pure: one student's events (any order) -> their dashboard row. */
export function studentRow(student: string, events: TeacherEvent[]): StudentRow {
  const evs = [...events].sort((a, b) => (a.at! < b.at! ? -1 : 1)); // oldest first
  const count = new Map<string, number>();
  const poor = new Set<string>();
  for (const e of evs) {
    if (!e.topic) continue;
    count.set(e.topic, (count.get(e.topic) ?? 0) + 1);
    if ((e.confidence === "low" || e.confidence === "none") && !e.ownNote) poor.add(e.topic);
  }
  const byCount = [...count.entries()].sort((a, b) => b[1] - a[1]);
  const sessions: SessionSummary[] = [];
  let cur: TeacherEvent[] = [];
  const flush = () => {
    if (!cur.length) return;
    const first = new Date(cur[0]!.at!).getTime();
    const last = new Date(cur[cur.length - 1]!.at!).getTime();
    const topics: string[] = [];
    for (const e of cur) if (e.topic && !topics.includes(e.topic)) topics.push(e.topic);
    sessions.push({
      start: cur[0]!.at!,
      minutes: Math.max(1, Math.round((last - first) / 60_000)),
      questions: cur.length,
      voice: cur.filter((e) => e.mode === "voice").length,
      topics: topics.slice(0, 3),
      unanswered: cur.filter((e) => (e.confidence === "low" || e.confidence === "none") && !e.ownNote).length,
    });
    cur = [];
  };
  for (const e of evs) {
    if (cur.length && new Date(e.at!).getTime() - new Date(cur[cur.length - 1]!.at!).getTime() > SESSION_GAP_MS) flush();
    cur.push(e);
  }
  flush();
  return {
    label: student.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase(),
    questions: evs.length,
    lastAt: evs[evs.length - 1]?.at ?? "",
    topics: byCount.slice(0, 3).map(([t]) => t),
    weak: byCount.filter(([t, n]) => n >= 3 || (n >= 2 && poor.has(t))).slice(0, 3).map(([t]) => t),
    sessions: sessions.reverse().slice(0, 3), // newest first
  };
}

// Shared across route bundles in one process (see lib/server/teachers.ts).
const memory: TeacherEvent[] = ((globalThis as { __tayyariTeacherEvents?: TeacherEvent[] }).__tayyariTeacherEvents ??= []);
export function resetTeacherStatsForTests(): void {
  memory.length = 0;
  ready = null;
}

/** Anonymous, stable per device and teacher: the same student counts once, and ids cannot be joined across teachers. */
export function studentHash(teacherId: string, raw: string): string {
  return createHash("sha256").update(`${teacherId}:${raw}`).digest("base64url").slice(0, 16);
}

/** "physics: Projectile motion (Class 11)" -> "Projectile motion" (the subject is kept when there is nothing else). */
export function topicFromTitle(title: string | undefined): string {
  if (!title) return "";
  const t = title.replace(/^Teacher's own note:\s*/, "").replace(/\s*(\([^)]*\)|\[[^\]]*\])\s*$/, "");
  const m = /^(physics|chemistry|maths|biology|engineering|cs|[a-z][a-z-]*):\s*(.+)$/i.exec(t);
  const topic = (m ? m[2]! : t).trim();
  // Some imported past-paper questions carry the paper name ("NEET-UG 2017") as their topic: not a topic.
  return /^(neet|jee|aieee|cbse|bitsat)\b/i.test(topic) ? "" : topic.slice(0, 80);
}

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists teacher_events (
      id bigserial primary key,
      teacher_id text not null,
      at timestamptz not null default now(),
      student text not null,
      mode text not null,
      language text not null,
      question text not null,
      topic text not null default '',
      confidence text not null,
      own_note boolean not null default false
    )`;
    await sql()`create index if not exists teacher_events_teacher_at on teacher_events (teacher_id, at desc)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export async function recordTeacherEvent(e: TeacherEvent): Promise<void> {
  const ev = { ...e, question: e.question.replace(/\s+/g, " ").trim().slice(0, 240), topic: e.topic.slice(0, 80) };
  try {
    if (dbEnabled()) {
      await ensureTable();
      // A voice turn can be sent twice (a speculative early request, then the confirmed one): count it once.
      await sql()`insert into teacher_events (teacher_id, student, mode, language, question, topic, confidence, own_note)
        select ${ev.teacherId}, ${ev.student}, ${ev.mode}, ${ev.language}, ${ev.question}, ${ev.topic}, ${ev.confidence}, ${ev.ownNote}
        where not exists (select 1 from teacher_events where teacher_id = ${ev.teacherId} and student = ${ev.student}
          and question = ${ev.question} and at > now() - interval '2 minutes')`;
    } else {
      const dup = memory.some((m) => m.teacherId === ev.teacherId && m.student === ev.student && m.question === ev.question && Date.now() - new Date(m.at!).getTime() < 120_000);
      if (dup) return;
      memory.push({ ...ev, at: new Date().toISOString() });
      if (memory.length > 20_000) memory.splice(0, memory.length - 20_000);
    }
  } catch (err) {
    console.error("[teacher-stats] insert failed:", (err as Error).message);
  }
}

/** India date of a timestamp, "2026-12-04". */
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** Pure aggregation over events (used for the memory store and in tests). */
export function aggregate(events: TeacherEvent[], days: number, now = Date.now()): TeacherStats {
  const since = now - days * 86_400_000;
  const evs = events.filter((e) => e.at && new Date(e.at).getTime() >= since);
  const count = <K extends string>(key: (e: TeacherEvent) => K) => {
    const m = new Map<K, number>();
    for (const e of evs) {
      const k = key(e);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const perDay: TeacherStats["perDay"] = [];
  const byDay = new Map(count((e) => istDay(e.at!)));
  for (let i = days - 1; i >= 0; i--) {
    const day = istDay(new Date(now - i * 86_400_000).toISOString());
    perDay.push({ day, questions: byDay.get(day) ?? 0 });
  }
  return {
    days,
    students: new Set(evs.map((e) => e.student)).size,
    questions: evs.length,
    voiceShare: evs.length ? evs.filter((e) => e.mode === "voice").length / evs.length : 0,
    perDay,
    languages: count((e) => e.language).map(([language, questions]) => ({ language, questions })),
    topics: count((e) => e.topic).slice(0, 8).map(([topic, questions]) => ({ topic, questions })),
    gaps: evs
      .filter((e) => (e.confidence === "none" || e.confidence === "low") && !e.ownNote)
      .sort((a, b) => (a.at! < b.at! ? 1 : -1))
      .slice(0, 10)
      .map((e) => ({ question: e.question, language: e.language, at: e.at! })),
    ownNoteShare: evs.length ? evs.filter((e) => e.ownNote).length / evs.length : 0,
    perStudent: [...groupBy(evs, (e) => e.student)]
      .map(([st, es]) => studentRow(st, es))
      .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
      .slice(0, 30),
  };
}

const rowToEvent = (r: Row): TeacherEvent => ({
  teacherId: String(r.teacher_id),
  student: String(r.student),
  mode: r.mode === "voice" ? "voice" : "text",
  language: String(r.language),
  question: String(r.question),
  topic: String(r.topic ?? ""),
  confidence: String(r.confidence) as TeacherEvent["confidence"],
  ownNote: !!r.own_note,
  at: new Date(r.at as string).toISOString(),
});

export async function teacherStats(teacherId: string, days = 7): Promise<TeacherStats> {
  const d = Math.min(30, Math.max(1, Math.round(days)));
  if (!dbEnabled()) return aggregate(memory.filter((e) => e.teacherId === teacherId), d);
  await ensureTable();
  // A teacher's last 30 days fit in memory comfortably at pilot scale; aggregate in one place for both stores.
  const rows = await sql()`select * from teacher_events where teacher_id = ${teacherId} and at > now() - make_interval(days => ${d}) order by at desc limit 5000`;
  return aggregate(rows.map(rowToEvent), d);
}

/** Questions per teacher in the last 7 days (admin list). */
export async function questionsByTeacher(): Promise<Record<string, number>> {
  if (!dbEnabled()) {
    const since = Date.now() - 7 * 86_400_000;
    const out: Record<string, number> = {};
    for (const e of memory) if (new Date(e.at!).getTime() >= since) out[e.teacherId] = (out[e.teacherId] ?? 0) + 1;
    return out;
  }
  await ensureTable();
  const rows = await sql()`select teacher_id, count(*)::int as n from teacher_events where at > now() - interval '7 days' group by teacher_id`;
  return Object.fromEntries(rows.map((r) => [String(r.teacher_id), Number(r.n)]));
}

/** One student's recent events with a teacher, newest first (student memory). */
export async function recentEventsFor(teacherId: string, student: string, days = 30, limit = 60): Promise<TeacherEvent[]> {
  const since = Date.now() - days * 86_400_000;
  if (!dbEnabled())
    return memory
      .filter((e) => e.teacherId === teacherId && e.student === student && new Date(e.at!).getTime() >= since)
      .reverse()
      .slice(0, limit);
  await ensureTable();
  const rows = await sql()`select * from teacher_events where teacher_id = ${teacherId} and student = ${student}
    and at > now() - make_interval(days => ${days}) order by at desc limit ${limit}`;
  return rows.map(rowToEvent);
}

/** A teacher's events since a time, oldest first (weekly signals, parent report). Capped for safety. */
/** The newest events since a time, newest first (for lists where recent matters more than old). */
export async function recentEventsSince(teacherId: string, sinceIso: string, limit = 5000): Promise<TeacherEvent[]> {
  if (!dbEnabled()) return memory.filter((e) => e.teacherId === teacherId && e.at! >= sinceIso).reverse().slice(0, limit);
  await ensureTable();
  const rows = await sql()`select * from teacher_events where teacher_id = ${teacherId} and at >= ${sinceIso} order by at desc limit ${limit}`;
  return rows.map(rowToEvent);
}

export async function eventsSince(teacherId: string, sinceIso: string, limit = 20_000): Promise<TeacherEvent[]> {
  if (!dbEnabled()) return memory.filter((e) => e.teacherId === teacherId && e.at! >= sinceIso).slice(0, limit);
  await ensureTable();
  const rows = await sql()`select * from teacher_events where teacher_id = ${teacherId} and at >= ${sinceIso} order by at limit ${limit}`;
  return rows.map(rowToEvent);
}
