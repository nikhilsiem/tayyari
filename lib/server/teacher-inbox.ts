// The teacher's inbox (docs/TWIN_PLAN.md phases 4 and 5).
//   "ask":    a question the AI handed to the real teacher ("I'll check with Sharma Sir"), or one the student sent
//             with "Ask Sharma Sir". The teacher replies; the reply reaches the student in the app and becomes a card.
//   "answer": a recent AI answer, for the teacher to approve or correct. A correction also reaches the student.
//   "held":   an AI answer the student has NOT seen yet (the teacher's "training wheels", docs/PILOT.md). Approving
//             sends it to the student as it is; correcting sends the teacher's words instead.
// Students are the anonymous per-teacher hash. Questions and answers are clipped; old rows are pruned.
// Neon table teacher_threads, or memory.
import { dbEnabled, sql, type Row } from "./db";

import { ACTION_STATUS, settle, studentView, ThreadRuleError, type ThreadKind, type ThreadStatus, type TutorAction } from "../thread-flow";
export type { ThreadKind, ThreadStatus, TutorAction } from "../thread-flow";

export interface Thread {
  id: string;
  kind: ThreadKind;
  student: string;
  question: string;
  answer: string;
  topic: string;
  language: string;
  status: ThreadStatus;
  reply: string;
  at: string;
  replyAt: string | null;
  seen: boolean;
  /** Knowledge cards the AI used for this answer (ids), so a correction or a report can count against them. */
  cards: string[];
  /** The photo the student sent with a held question (JPEG data URL), so the tutor checks what the student saw; else "". */
  image: string;
  /** The turns just before the question (the student's earlier message and the AI's reply), so a follow-up makes sense. */
  context: string;
}

/** What a student sees of a thread: their question and the teacher's words. */
export interface StudentReply {
  id: string;
  question: string;
  reply: string;
  /** reply: the teacher's answer to an ask; correction: the teacher corrected an answer; checked: the teacher approved
   *  a held answer, which the student sees now for the first time. */
  kind: "reply" | "correction" | "checked";
  at: string;
}

const LIMIT = { question: 800, answer: 3000, reply: 3000, keepDays: 60, image: 1_200_000, context: 1500 };
/** Only a photo the chat route already checked (a JPEG or PNG data URL), and not a huge one. */
/** Whether the inbox can keep this photo for the tutor (JPEG or PNG, up to about 1.2 MB). A question whose photo cannot be kept is not held. */
export const canKeepImage = (s: string | undefined): s is string => !!s && /^data:image\/(jpeg|png);base64,/.test(s) && s.length <= LIMIT.image;
const keepImage = (s: string | undefined) => (canKeepImage(s) ? s : "");

interface MemThread extends Thread {
  teacherId: string;
}
const g = globalThis as { __brightorThreads?: MemThread[]; __brightorThreadSeq?: number };
const mem: MemThread[] = (g.__brightorThreads ??= []);

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists teacher_threads (
      id bigserial primary key,
      teacher_id text not null,
      kind text not null,
      student text not null,
      question text not null default '',
      answer text not null default '',
      topic text not null default '',
      language text not null default '',
      status text not null default 'new',
      reply text not null default '',
      at timestamptz not null default now(),
      reply_at timestamptz,
      seen boolean not null default false,
      cards text not null default ''
    )`;
    await sql()`alter table teacher_threads add column if not exists cards text not null default ''`;
    await sql()`alter table teacher_threads add column if not exists image text not null default ''`;
    await sql()`alter table teacher_threads add column if not exists context text not null default ''`;
    await sql()`create index if not exists teacher_threads_teacher on teacher_threads (teacher_id, kind, status, at desc)`;
    await sql()`create index if not exists teacher_threads_student on teacher_threads (teacher_id, student)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export function resetInboxForTests(): void {
  mem.length = 0;
  ready = null;
}

const fromRow = (r: Row): Thread => ({
  id: String(r.id),
  kind: r.kind === "ask" || r.kind === "held" ? r.kind : "answer",
  student: String(r.student),
  question: String(r.question ?? ""),
  answer: String(r.answer ?? ""),
  topic: String(r.topic ?? ""),
  language: String(r.language ?? ""),
  status: String(r.status ?? "new") as ThreadStatus,
  reply: String(r.reply ?? ""),
  at: new Date(r.at as string).toISOString(),
  replyAt: r.reply_at ? new Date(r.reply_at as string).toISOString() : null,
  seen: !!r.seen,
  cards: String(r.cards ?? "").split(",").filter(Boolean),
  image: String(r.image ?? ""),
  context: String(r.context ?? ""),
});
const strip = ({ teacherId: _t, ...t }: MemThread): Thread => t;

export async function addThread(
  teacherId: string,
  t: { kind: ThreadKind; student: string; question: string; answer?: string; topic?: string; language?: string; cards?: string[]; image?: string; context?: string },
): Promise<Thread | null> {
  const v = {
    kind: t.kind,
    student: t.student.slice(0, 64),
    question: t.question.trim().slice(0, LIMIT.question),
    answer: (t.answer ?? "").trim().slice(0, LIMIT.answer),
    topic: (t.topic ?? "").slice(0, 80),
    language: (t.language ?? "").slice(0, 10),
    cards: (t.cards ?? []).filter((x) => /^\d+$/.test(x)).slice(0, 6),
    image: keepImage(t.image),
    context: (t.context ?? "").trim().slice(0, LIMIT.context),
  };
  if (!v.question) return null;
  if (!dbEnabled()) {
    // The same question asked again (a retry, a barge-in resend) within a minute is one thread.
    // Only into a thread the tutor has not acted on yet: a settled one keeps what the student was shown.
    // Never with a photo: two photos with the same words are two questions, and the tutor must see the one they approve.
    const dup = !v.image && mem.find((x) => x.teacherId === teacherId && x.student === v.student && x.question === v.question && x.status === "new" && !x.image && Date.now() - Date.parse(x.at) < 60_000);
    if (dup) {
      if (v.kind !== "answer" && dup.kind === "answer") dup.kind = v.kind;
      if (v.answer) dup.answer = v.answer;
      if (v.cards.length) dup.cards = v.cards;
      return strip(dup);
    }
    const row: MemThread = { teacherId, id: String((g.__brightorThreadSeq = (g.__brightorThreadSeq ?? 0) + 1)), ...v, status: "new", reply: "", at: new Date().toISOString(), replyAt: null, seen: false };
    mem.push(row);
    return strip(row);
  }
  await ensureTable();
  const dup = v.image ? [] : await sql()`select id from teacher_threads where teacher_id = ${teacherId} and student = ${v.student} and question = ${v.question}
    and status = 'new' and image = '' and at > now() - interval '1 minute' limit 1`;
  if (dup[0]) {
    const rows = await sql()`update teacher_threads set answer = case when ${v.answer} = '' then answer else ${v.answer} end,
      cards = case when ${v.cards.join(",")} = '' then cards else ${v.cards.join(",")} end,
      kind = case when ${v.kind} <> 'answer' and kind = 'answer' then ${v.kind} else kind end where id = ${dup[0].id} and status = 'new' returning *`;
    return rows[0] ? fromRow(rows[0]) : null;
  }
  const rows = await sql()`insert into teacher_threads (teacher_id, kind, student, question, answer, topic, language, cards, image, context)
    values (${teacherId}, ${v.kind}, ${v.student}, ${v.question}, ${v.answer}, ${v.topic}, ${v.language}, ${v.cards.join(",")}, ${v.image}, ${v.context}) returning *`;
  // Now and then: drop old rows the teacher never acted on, and old answers the teacher already handled.
  // A held answer nobody acted on is kept: a student is still waiting for it.
  if (Math.random() < 0.02)
    await sql()`delete from teacher_threads where at < now() - make_interval(days => ${LIMIT.keepDays}) and not (kind = 'held' and status = 'new')`.catch(() => undefined);
  return rows[0] ? fromRow(rows[0]) : null;
}

/** The teacher's view: open asks (oldest first, so nobody waits forever), then recent answers to review. */
export async function inbox(teacherId: string, limit = 30): Promise<{ asks: Thread[]; held: Thread[]; answers: Thread[]; done: Thread[] }> {
  let all: Thread[];
  if (!dbEnabled()) all = mem.filter((t) => t.teacherId === teacherId).map(strip);
  else {
    await ensureTable();
    // Each list is read on its own, so a busy day of sent answers never pushes a waiting student off the page.
    // Students wait on held answers and asks: oldest first. Sent answers to review: newest first.
    const rows = await sql()`(select * from teacher_threads where teacher_id = ${teacherId} and status = 'new' and kind = 'held' order by at asc limit ${limit})
      union all (select * from teacher_threads where teacher_id = ${teacherId} and status = 'new' and kind = 'ask' order by at asc limit ${limit})
      union all (select * from teacher_threads where teacher_id = ${teacherId} and status = 'new' and kind = 'answer' order by at desc limit ${limit})
      union all (select * from teacher_threads where teacher_id = ${teacherId} and status in ('replied', 'corrected', 'approved') order by coalesce(reply_at, at) desc limit 10)`;
    all = rows.map(fromRow);
  }
  const open = all.filter((t) => t.status === "new");
  return {
    asks: open.filter((t) => t.kind === "ask").sort((a, b) => (a.at < b.at ? -1 : 1)).slice(0, limit),
    // Students are waiting for these: oldest first.
    held: open.filter((t) => t.kind === "held").sort((a, b) => (a.at < b.at ? -1 : 1)).slice(0, limit),
    answers: open.filter((t) => t.kind === "answer").sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit),
    done: all.filter((t) => t.status !== "new" && t.status !== "dismissed").sort((a, b) => ((a.replyAt ?? a.at) < (b.replyAt ?? b.at) ? 1 : -1)).slice(0, 10),
  };
}

export async function getThread(teacherId: string, id: string): Promise<Thread | null> {
  if (!dbEnabled()) {
    const t = mem.find((x) => x.teacherId === teacherId && x.id === id);
    return t ? strip(t) : null;
  }
  await ensureTable();
  const rows = await sql()`select * from teacher_threads where teacher_id = ${teacherId} and id = ${Number(id) || 0}`;
  return rows[0] ? fromRow(rows[0]) : null;
}

/**
 * The teacher acts on a thread (rules in lib/thread-flow.ts: throws ThreadRuleError when the action is not allowed).
 * A reply, correction or approved held answer is shown to the student (seen = false). Null when there is no such thread.
 */
export async function settleThread(teacherId: string, id: string, action: TutorAction, text = ""): Promise<Thread | null> {
  const cur = await getThread(teacherId, id);
  if (!cur) return null;
  const next = settle(cur, action, text);
  if (!dbEnabled()) {
    const t = mem.find((x) => x.teacherId === teacherId && x.id === id);
    if (!t) return null;
    if (t.status !== cur.status) throw new ThreadRuleError("already_settled", "the tutor already acted on this thread");
    // The photo was for the tutor's check; once they acted it is not kept.
    Object.assign(t, { status: next.status, reply: next.reply, replyAt: new Date().toISOString(), seen: false, image: "" });
    return strip(t);
  }
  await ensureTable();
  // "and status = <what settle saw>": two taps or two tabs at once settle it once; the second is refused like any repeat.
  const rows = await sql()`update teacher_threads set status = ${ACTION_STATUS[action]}, reply = ${next.reply}, reply_at = now(), seen = false, image = ''
    where teacher_id = ${teacherId} and id = ${Number(id) || 0} and status = ${cur.status} returning *`;
  if (!rows[0]) throw new ThreadRuleError("already_settled", "the tutor already acted on this thread");
  return fromRow(rows[0]);
}

/** The cards behind a student's recent answer to this question (for a student's report), or []. */
export async function cardsForAnswer(teacherId: string, student: string, question: string): Promise<string[]> {
  const q = question.trim().slice(0, LIMIT.question);
  if (!q) return [];
  if (!dbEnabled()) {
    const t = mem.filter((x) => x.teacherId === teacherId && x.student === student && x.question === q).pop();
    return t?.cards ?? [];
  }
  await ensureTable();
  const rows = await sql()`select cards from teacher_threads where teacher_id = ${teacherId} and student = ${student} and question = ${q}
    and at > now() - interval '7 days' order by at desc limit 1`;
  return String(rows[0]?.cards ?? "").split(",").filter(Boolean);
}

/** The student's view: the teacher's replies and corrections to their questions, unseen first. */
export async function studentReplies(teacherId: string, student: string, onlyUnseen = false): Promise<StudentReply[]> {
  let list: Thread[];
  if (!dbEnabled()) list = mem.filter((t) => t.teacherId === teacherId && t.student === student).map(strip);
  else {
    await ensureTable();
    list = (await sql()`select * from teacher_threads where teacher_id = ${teacherId} and student = ${student}
      and (status in ('replied', 'corrected') or (kind = 'held' and status = 'approved')) order by reply_at desc limit 20`).map(fromRow);
  }
  // What the student sees comes from one rule (lib/thread-flow.ts studentView); the query above only narrows the rows.
  return list
    .filter((t) => !onlyUnseen || !t.seen)
    .sort((a, b) => ((a.replyAt ?? "") < (b.replyAt ?? "") ? 1 : -1))
    .flatMap((t) => {
      const v = studentView(t);
      return v ? [{ id: t.id, question: t.question, reply: v.reply, kind: v.kind, at: t.replyAt ?? t.at }] : [];
    });
}

export async function markSeen(teacherId: string, student: string, id: string): Promise<void> {
  if (!dbEnabled()) {
    const t = mem.find((x) => x.teacherId === teacherId && x.student === student && x.id === id);
    if (t) t.seen = true;
    return;
  }
  await ensureTable();
  await sql()`update teacher_threads set seen = true where teacher_id = ${teacherId} and student = ${student} and id = ${Number(id) || 0}`;
}

/** Account deletion (lib/server/accounts.ts): the student's threads with every teacher. */
export async function deleteStudentThreads(students: string[]): Promise<void> {
  if (!students.length) return;
  if (!dbEnabled()) {
    for (let i = mem.length - 1; i >= 0; i--) if (students.includes(mem[i]!.student)) mem.splice(i, 1);
    return;
  }
  await ensureTable();
  await sql()`delete from teacher_threads where student = any(${students})`;
}

export async function deleteTeacherThreads(teacherId: string): Promise<void> {
  if (!dbEnabled()) {
    for (let i = mem.length - 1; i >= 0; i--) if (mem[i]!.teacherId === teacherId) mem.splice(i, 1);
    return;
  }
  await ensureTable();
  await sql()`delete from teacher_threads where teacher_id = ${teacherId}`;
}

/** Every thread since a time, any status (weekly signals: accuracy, turnaround). */
export async function threadsSince(teacherId: string, sinceIso: string): Promise<Thread[]> {
  if (!dbEnabled()) return mem.filter((t) => t.teacherId === teacherId && (t.at >= sinceIso || (t.replyAt ?? "") >= sinceIso)).map(strip);
  await ensureTable();
  return (await sql()`select * from teacher_threads where teacher_id = ${teacherId} and (at >= ${sinceIso} or reply_at >= ${sinceIso}) order by at limit 10000`).map(fromRow);
}
