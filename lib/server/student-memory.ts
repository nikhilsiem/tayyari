// Per-student memory, per teacher: what the student covered, where they struggle, and pending homework.
// Covered and struggles come from teacher_events (lib/server/teacher-stats.ts), so there is one source of truth;
// homework is set by the teacher on their dashboard and marked done by the student.
// Privacy: the student is the same anonymous per-teacher hash as on the dashboard; no names.
import { dbEnabled, sql, type Row } from "./db";
import type { TeacherEvent } from "./teacher-stats";
import { recentEventsFor } from "./teacher-stats";

export interface Homework {
  id: string;
  text: string;
  createdAt: string;
}

export interface StudentMemory {
  /** Topics asked about recently, newest first. */
  covered: string[];
  /** Topics the student keeps coming back to, or that the notes could not answer well. */
  struggles: string[];
  /** Homework from this teacher the student has not marked done. */
  homework: Homework[];
  /** Questions asked in the window (0 = a new student). */
  questions: number;
  /** The teacher's advice for this student only (a correction or reply they chose not to teach the AI for everyone). */
  teacherNotes?: string[];
}

export const EMPTY_MEMORY: StudentMemory = { covered: [], struggles: [], homework: [], questions: 0 };
export const HOMEWORK_MAX = 300;

/** Pure: derive covered/struggles from a student's events (newest first). Unit-tested. */
export function deriveMemory(events: TeacherEvent[], homework: Homework[], doneIds: Set<string>): StudentMemory {
  const covered: string[] = [];
  const count = new Map<string, number>();
  const weak = new Set<string>();
  for (const e of events) {
    if (!e.topic) continue;
    if (!covered.includes(e.topic)) covered.push(e.topic);
    count.set(e.topic, (count.get(e.topic) ?? 0) + 1);
    if (e.confidence === "low" || e.confidence === "none") weak.add(e.topic);
  }
  const struggles = [...count.entries()]
    .filter(([t, n]) => n >= 3 || (n >= 2 && weak.has(t)))
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
  return {
    covered: covered.slice(0, 6),
    struggles: struggles.slice(0, 3),
    homework: homework.filter((h) => !doneIds.has(h.id)).slice(0, 2),
    questions: events.length,
  };
}

/** The block added to the system prompt. Empty for a new student. */
export function memoryBlock(m: StudentMemory, teacherName: string): string {
  if (!m.questions && !m.homework.length && !m.teacherNotes?.length) return "";
  const lines: string[] = [];
  if (m.teacherNotes?.length)
    lines.push(`${teacherName} told you, for this student only: ${m.teacherNotes.map((n) => `"${n.replace(/"/g, "'")}"`).join("; ")}. Follow it with this student.`);
  if (m.covered.length) lines.push(`Covered recently: ${m.covered.join("; ")}.`);
  if (m.struggles.length) lines.push(`Finds hard (asked several times): ${m.struggles.join("; ")}. Go slower here and check understanding with one question.`);
  if (m.homework.length) lines.push(`Homework from ${teacherName} not marked done: ${m.homework.map((h) => `"${h.text}"`).join("; ")}. Early in a new conversation, ask once whether they did it; do not repeat it every turn.`);
  return `\n\nWHAT YOU REMEMBER ABOUT THIS STUDENT (from earlier sessions; use it naturally, never read it out as a list):\n${lines.join("\n")}`;
}

/* ---------------------------------------------------------------- storage */

interface HomeworkRow extends Homework {
  teacherId: string;
  active: boolean;
}
const g = globalThis as { __tayyariHomework?: HomeworkRow[]; __tayyariHomeworkDone?: Set<string> };
const memHomework: HomeworkRow[] = (g.__tayyariHomework ??= []);
const memDone: Set<string> = (g.__tayyariHomeworkDone ??= new Set()); // `${homeworkId}|${student}`

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists teacher_homework (
      id bigserial primary key,
      teacher_id text not null,
      text text not null,
      active boolean not null default true,
      created_at timestamptz not null default now()
    )`;
    await sql()`create table if not exists teacher_student_notes (
      id bigserial primary key,
      teacher_id text not null,
      student text not null,
      text text not null,
      at timestamptz not null default now()
    )`;
    await sql()`create index if not exists teacher_student_notes_student on teacher_student_notes (teacher_id, student)`;
    await sql()`create table if not exists homework_done (
      homework_id bigint not null,
      student text not null,
      at timestamptz not null default now(),
      primary key (homework_id, student)
    )`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/* ---------------------------------------------------------------- the teacher's notes for one student */

export const STUDENT_NOTE_MAX = 600;
const memNotes: { teacherId: string; student: string; text: string; at: number }[] = ((g as { __brightorStudentNotes?: { teacherId: string; student: string; text: string; at: number }[] }).__brightorStudentNotes ??= []);

/** Advice from the teacher for one student only (a correction or reply they did not want taught to everyone). */
export async function addStudentNote(teacherId: string, student: string, text: string): Promise<void> {
  const t = text.replace(/\s+/g, " ").trim().slice(0, STUDENT_NOTE_MAX);
  if (!t) return;
  if (!dbEnabled()) {
    memNotes.push({ teacherId, student, text: t, at: Date.now() });
    return;
  }
  await ensureTables();
  await sql()`insert into teacher_student_notes (teacher_id, student, text) values (${teacherId}, ${student}, ${t})`;
}

/** The newest few, newest first. */
export async function studentNotes(teacherId: string, student: string, limit = 3): Promise<string[]> {
  if (!dbEnabled())
    return memNotes
      .filter((n) => n.teacherId === teacherId && n.student === student)
      .sort((a, b) => b.at - a.at)
      .slice(0, limit)
      .map((n) => n.text);
  await ensureTables();
  const rows = await sql()`select text from teacher_student_notes where teacher_id = ${teacherId} and student = ${student} order by at desc limit ${limit}`;
  return rows.map((r) => String(r.text));
}

export async function deleteTeacherStudentNotes(teacherId: string): Promise<void> {
  if (!dbEnabled()) {
    for (let i = memNotes.length - 1; i >= 0; i--) if (memNotes[i]!.teacherId === teacherId) memNotes.splice(i, 1);
    return;
  }
  await ensureTables();
  await sql()`delete from teacher_student_notes where teacher_id = ${teacherId}`;
}

const rowToHomework = (r: Row): Homework => ({ id: String(r.id), text: String(r.text), createdAt: new Date(r.created_at as string).toISOString() });

export async function listHomework(teacherId: string): Promise<Homework[]> {
  if (!dbEnabled()) return memHomework.filter((h) => h.teacherId === teacherId && h.active).map(({ id, text, createdAt }) => ({ id, text, createdAt })).reverse();
  await ensureTables();
  const rows = await sql()`select id, text, created_at from teacher_homework where teacher_id = ${teacherId} and active order by created_at desc limit 5`;
  return rows.map(rowToHomework);
}

export async function addHomework(teacherId: string, text: string): Promise<Homework> {
  const t = text.replace(/\s+/g, " ").trim().slice(0, HOMEWORK_MAX);
  if (!dbEnabled()) {
    const h: HomeworkRow = { id: String(Date.now()), text: t, createdAt: new Date().toISOString(), teacherId, active: true };
    memHomework.push(h);
    return { id: h.id, text: h.text, createdAt: h.createdAt };
  }
  await ensureTables();
  const [r] = await sql()`insert into teacher_homework (teacher_id, text) values (${teacherId}, ${t}) returning id, text, created_at`;
  return rowToHomework(r!);
}

export async function closeHomework(teacherId: string, id: string): Promise<void> {
  if (!dbEnabled()) {
    const h = memHomework.find((x) => x.teacherId === teacherId && x.id === id);
    if (h) h.active = false;
    return;
  }
  await ensureTables();
  await sql()`update teacher_homework set active = false where teacher_id = ${teacherId} and id = ${Number(id) || 0}`;
}

/** Homework ids (of this teacher) the student marked done. */
async function doneFor(teacherId: string, student: string, homework: Homework[]): Promise<Set<string>> {
  if (!homework.length) return new Set();
  if (!dbEnabled()) return new Set(homework.filter((h) => memDone.has(`${h.id}|${student}`)).map((h) => h.id));
  const rows = await sql()`select d.homework_id from homework_done d join teacher_homework h on h.id = d.homework_id
    where h.teacher_id = ${teacherId} and d.student = ${student}`;
  return new Set(rows.map((r) => String(r.homework_id)));
}

export async function markHomeworkDone(teacherId: string, id: string, student: string): Promise<boolean> {
  const hw = await listHomework(teacherId);
  if (!hw.some((h) => h.id === id)) return false;
  if (!dbEnabled()) {
    memDone.add(`${id}|${student}`);
    return true;
  }
  await sql()`insert into homework_done (homework_id, student) values (${Number(id)}, ${student}) on conflict do nothing`;
  return true;
}

/** How many students marked each homework done (teacher dashboard). */
export async function homeworkDoneCounts(teacherId: string): Promise<Record<string, number>> {
  const hw = await listHomework(teacherId);
  if (!dbEnabled()) return Object.fromEntries(hw.map((h) => [h.id, [...memDone].filter((k) => k.startsWith(`${h.id}|`)).length]));
  if (!hw.length) return {};
  const rows = await sql()`select d.homework_id, count(*)::int as n from homework_done d join teacher_homework h on h.id = d.homework_id
    where h.teacher_id = ${teacherId} and h.active group by d.homework_id`;
  return Object.fromEntries(rows.map((r) => [String(r.homework_id), Number(r.n)]));
}

/** A student's memory with this teacher. Never throws (memory is a nicety; a reply must not fail on it). */
export async function studentMemory(teacherId: string, student: string): Promise<StudentMemory> {
  try {
    const [events, homework, teacherNotes] = await Promise.all([
      recentEventsFor(teacherId, student),
      listHomework(teacherId).catch(() => []),
      studentNotes(teacherId, student).catch(() => []),
    ]);
    const done = await doneFor(teacherId, student, homework).catch(() => new Set<string>());
    return { ...deriveMemory(events, homework, done), ...(teacherNotes.length ? { teacherNotes } : {}) };
  } catch (e) {
    console.error("[memory]", (e as Error).message);
    return EMPTY_MEMORY;
  }
}
