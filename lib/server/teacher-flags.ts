// Answers a student reported ("Report this answer"), routed to the teacher whose AI gave them, for review on the
// teacher's dashboard. The owner still sees every report in /admin (lib/server/pilot.ts feedback table).
// Privacy: the student is the anonymous per-teacher hash; the question and answer are clipped.
import { dbEnabled, sql, type Row } from "./db";

export interface TeacherFlag {
  id: string;
  student: string;
  reason: string;
  question: string;
  answer: string;
  language: string;
  at: string;
  reviewed: boolean;
}

interface MemFlag extends TeacherFlag {
  teacherId: string;
}
const mem: MemFlag[] = ((globalThis as { __tayyariTeacherFlags?: MemFlag[] }).__tayyariTeacherFlags ??= []);
export function resetTeacherFlagsForTests(): void {
  mem.length = 0;
  ready = null;
}

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= sql()`create table if not exists teacher_flags (
      id bigserial primary key,
      teacher_id text not null,
      student text not null,
      reason text not null default '',
      question text not null default '',
      answer text not null default '',
      language text not null default '',
      reviewed boolean not null default false,
      at timestamptz not null default now()
    )`
    .then(() => undefined)
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

export async function addTeacherFlag(teacherId: string, f: Omit<TeacherFlag, "id" | "at" | "reviewed">): Promise<void> {
  const v = { ...f, question: f.question.slice(0, 600), answer: f.answer.slice(0, 2000), reason: f.reason.slice(0, 60), language: f.language.slice(0, 10) };
  if (!dbEnabled()) {
    mem.push({ ...v, teacherId, id: String(mem.length + 1), at: new Date().toISOString(), reviewed: false });
    return;
  }
  await ensureTable();
  await sql()`insert into teacher_flags (teacher_id, student, reason, question, answer, language)
    values (${teacherId}, ${v.student}, ${v.reason}, ${v.question}, ${v.answer}, ${v.language})`;
}

const rowToFlag = (r: Row): TeacherFlag => ({
  id: String(r.id),
  student: String(r.student),
  reason: String(r.reason),
  question: String(r.question),
  answer: String(r.answer),
  language: String(r.language),
  at: new Date(r.at as string).toISOString(),
  reviewed: !!r.reviewed,
});

/** Unreviewed first, newest first. */
export async function listTeacherFlags(teacherId: string, limit = 20): Promise<TeacherFlag[]> {
  if (!dbEnabled())
    return mem
      .filter((f) => f.teacherId === teacherId)
      .sort((a, b) => Number(a.reviewed) - Number(b.reviewed) || (a.at < b.at ? 1 : -1))
      .slice(0, limit)
      .map(({ teacherId: _t, ...f }) => f);
  await ensureTable();
  const rows = await sql()`select * from teacher_flags where teacher_id = ${teacherId} order by reviewed, at desc limit ${limit}`;
  return rows.map(rowToFlag);
}

export async function reviewTeacherFlag(teacherId: string, id: string): Promise<void> {
  if (!dbEnabled()) {
    const f = mem.find((x) => x.teacherId === teacherId && x.id === id);
    if (f) f.reviewed = true;
    return;
  }
  await ensureTable();
  await sql()`update teacher_flags set reviewed = true where teacher_id = ${teacherId} and id = ${Number(id) || 0}`;
}

/** Reports since a time (weekly signals). */
export async function flagsSince(teacherId: string, sinceIso: string): Promise<TeacherFlag[]> {
  if (!dbEnabled())
    return mem.filter((f) => f.teacherId === teacherId && f.at >= sinceIso).map(({ teacherId: _t, ...f }) => f);
  await ensureTable();
  return (await sql()`select * from teacher_flags where teacher_id = ${teacherId} and at >= ${sinceIso} order by at limit 5000`).map(rowToFlag);
}
