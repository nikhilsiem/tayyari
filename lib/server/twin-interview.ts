// The teacher's answers to the setup interview (lib/twin.ts INTERVIEW), kept so an answer can be redone and its cards
// rebuilt. Neon table teacher_interview, or memory.
import { dbEnabled, sql } from "./db";

const mem: Map<string, Map<string, string>> = ((globalThis as { __brightorInterview?: Map<string, Map<string, string>> }).__brightorInterview ??= new Map());

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= sql()`create table if not exists teacher_interview (
      teacher_id text not null,
      qid text not null,
      answer text not null,
      updated_at timestamptz not null default now(),
      primary key (teacher_id, qid)
    )`
    .then(() => undefined)
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

export function resetInterviewForTests(): void {
  mem.clear();
  ready = null;
}

export async function saveInterviewAnswer(teacherId: string, qid: string, answer: string): Promise<void> {
  const a = answer.trim().slice(0, 8000);
  if (!dbEnabled()) {
    const m = mem.get(teacherId) ?? new Map<string, string>();
    m.set(qid, a);
    mem.set(teacherId, m);
    return;
  }
  await ensureTable();
  await sql()`insert into teacher_interview (teacher_id, qid, answer) values (${teacherId}, ${qid}, ${a})
    on conflict (teacher_id, qid) do update set answer = excluded.answer, updated_at = now()`;
}

export async function interviewAnswers(teacherId: string): Promise<Record<string, string>> {
  if (!dbEnabled()) return Object.fromEntries(mem.get(teacherId) ?? []);
  await ensureTable();
  const rows = await sql()`select qid, answer from teacher_interview where teacher_id = ${teacherId}`;
  return Object.fromEntries(rows.map((r) => [String(r.qid), String(r.answer)]));
}

export async function deleteInterview(teacherId: string): Promise<void> {
  if (!dbEnabled()) return void mem.delete(teacherId);
  await ensureTable();
  await sql()`delete from teacher_interview where teacher_id = ${teacherId}`;
}
