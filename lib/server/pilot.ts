// Pilot rules on top of Neon: who may use the app, how many answers a student gets per day,
// usage records (for cost tracking) and "report this answer" feedback.
import { dbEnabled, sql, type Row } from "./db";

export function pilotOn(): boolean {
  return process.env.PILOT_MODE === "1";
}

/** The access code of the caller: only trusted when the middleware (PILOT_MODE=1) set the header. */
export function studentCode(req: Request): string | null {
  return pilotOn() ? req.headers.get("x-pilot-student") : null;
}

export interface Student {
  code: string;
  name: string;
  active: boolean;
  dailyCap: number;
  avatarMinCap: number;
  usedToday: number;
}

const TTL_MS = 30_000;
const cache = new Map<string, { at: number; s: Student }>();
export function resetPilotCache(): void {
  cache.clear();
}

const n = (v: unknown): number => Number(v ?? 0) || 0;

/** One round trip: the student's limits and how many answers they used today (India time). */
export async function getStudent(code: string, fresh = false): Promise<Student | null> {
  if (!dbEnabled()) return null;
  const hit = cache.get(code);
  if (hit && !fresh && Date.now() - hit.at < TTL_MS) return hit.s;
  const rows = await sql()`
    select s.code, s.name, s.active, s.daily_answer_cap, s.monthly_avatar_min,
      (select count(*) from usage_events e
         where e.student_code = s.code and e.kind = 'chat'
           and e.day = (now() at time zone 'Asia/Kolkata')::date) as used_today
    from pilot_students s where s.code = ${code}`;
  const r = rows[0];
  if (!r) return null;
  const s: Student = {
    code: String(r.code),
    name: String(r.name ?? ""),
    active: r.active === true,
    dailyCap: n(r.daily_answer_cap),
    avatarMinCap: n(r.monthly_avatar_min),
    usedToday: n(r.used_today),
  };
  cache.set(code, { at: Date.now(), s });
  return s;
}

export type Quota = { ok: true; student: Student } | { ok: false; reason: "unknown" | "inactive" | "daily_limit"; student: Student | null };

/** Called before each AI answer. Fails open if the database is down so a DB blip never stops teaching. */
export async function checkChatQuota(code: string): Promise<Quota> {
  let s: Student | null;
  try {
    s = await getStudent(code);
  } catch (e) {
    console.error("[pilot] quota lookup failed, allowing:", (e as Error).message);
    return { ok: true, student: { code, name: "", active: true, dailyCap: 0, avatarMinCap: 0, usedToday: 0 } };
  }
  if (!s) return { ok: false, reason: "unknown", student: null };
  if (!s.active) return { ok: false, reason: "inactive", student: s };
  if (s.dailyCap > 0 && s.usedToday >= s.dailyCap) return { ok: false, reason: "daily_limit", student: s };
  return { ok: true, student: s };
}

export type UsageKind = "chat" | "stt" | "tts_chars" | "avatar_sec";

export async function recordUsage(code: string, kind: UsageKind, amount = 1): Promise<void> {
  if (!dbEnabled()) return;
  const hit = cache.get(code);
  if (hit && kind === "chat") hit.s.usedToday += 1;
  try {
    await sql()`insert into usage_events (student_code, kind, amount) values (${code}, ${kind}, ${amount})`;
  } catch (e) {
    console.error("[pilot] usage insert failed:", (e as Error).message);
  }
}

/** Avatar seconds used this month (India time). */
export async function avatarSecondsThisMonth(code: string): Promise<number> {
  if (!dbEnabled()) return 0;
  const rows = await sql()`
    select coalesce(sum(amount), 0) as sec from usage_events
    where student_code = ${code} and kind = 'avatar_sec'
      and month = to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM')`;
  return n(rows[0]?.sec);
}

export async function joinWithCode(code: string): Promise<{ name: string } | null> {
  if (!dbEnabled()) return null;
  const s = await getStudent(code, true);
  return s && s.active ? { name: s.name } : null;
}

export interface FeedbackInput {
  messageId?: string;
  rating: -1 | 1;
  reason?: string;
  question?: string;
  answer?: string;
  language?: string;
  mode?: string;
}

const clip = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export function parseFeedback(body: unknown): FeedbackInput | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.rating !== -1 && b.rating !== 1) return null;
  return {
    rating: b.rating,
    messageId: clip(b.messageId, 80) ?? undefined,
    reason: clip(b.reason, 60) ?? undefined,
    question: clip(b.question, 800) ?? undefined,
    answer: clip(b.answer, 4000) ?? undefined,
    language: clip(b.language, 10) ?? undefined,
    mode: clip(b.mode, 10) ?? undefined,
  };
}

export async function saveFeedback(code: string | null, f: FeedbackInput): Promise<void> {
  if (!dbEnabled()) return;
  await sql()`
    insert into feedback (student_code, message_id, rating, reason, question, answer, language, mode)
    values (${code}, ${f.messageId ?? null}, ${f.rating}, ${f.reason ?? null}, ${f.question ?? null}, ${f.answer ?? null}, ${f.language ?? null}, ${f.mode ?? null})`;
}

export interface AdminSummary {
  today: Row[];
  month: Row[];
  feedback: Row[];
}

/** For the owner's /admin page: usage per student today and this month, and the latest reports. */
export async function adminSummary(): Promise<AdminSummary> {
  const today = await sql()`
    select s.name, s.code,
      count(*) filter (where e.kind = 'chat') as answers,
      coalesce(sum(e.amount) filter (where e.kind = 'tts_chars'), 0) as voice_chars,
      coalesce(sum(e.amount) filter (where e.kind = 'avatar_sec'), 0) / 60 as avatar_min,
      s.daily_answer_cap as cap
    from pilot_students s
    left join usage_events e on e.student_code = s.code and e.day = (now() at time zone 'Asia/Kolkata')::date
    group by s.code, s.name, s.daily_answer_cap order by answers desc, s.name`;
  const month = await sql()`
    select s.name, s.code,
      count(*) filter (where e.kind = 'chat') as answers,
      count(*) filter (where e.kind = 'stt') as voice_turns,
      coalesce(sum(e.amount) filter (where e.kind = 'tts_chars'), 0) as voice_chars,
      coalesce(sum(e.amount) filter (where e.kind = 'avatar_sec'), 0) / 60 as avatar_min,
      s.monthly_avatar_min as avatar_cap
    from pilot_students s
    left join usage_events e on e.student_code = s.code and e.month = to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM')
    group by s.code, s.name, s.monthly_avatar_min order by answers desc, s.name`;
  const feedback = await sql()`
    select f.created_at, s.name, f.rating, f.reason, f.language, f.mode, f.question, f.answer
    from feedback f left join pilot_students s on s.code = f.student_code
    order by f.created_at desc limit 60`;
  return { today, month, feedback };
}
