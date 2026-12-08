// The real cost per active student (docs/PILOT.md, go/kill line "cost per active student, measured").
//
// What is MEASURED, per day, teacher and anonymous student (the same per-teacher hash as the dashboard):
//   answers         one per chat answer (text or voice turn)
//   llm_in_chars    characters sent to the chat model (system prompt, notes, conversation); a photo counts IMAGE_CHARS
//   llm_out_chars   characters the model wrote
//   tts_chars       characters sent to the speech vendor
//   tts_cached_chars characters served from the spoken-audio cache instead (free)
//   stt_seconds     ESTIMATED from the voice turn's transcript length (the streaming relay does not report seconds)
// What is ASSUMED: the price of each unit (COST_RATES below, overridable with the COST_RATES env as JSON). Today's
// production runs on free tiers, so the cash cost is close to zero; these rates price the same usage on paid vendors
// (Sarvam's published card, docs/ARCHITECTURE.md section 7.3), which is the number the batch price must cover.
//
// Neon table usage_meter (one row per day, teacher, student and kind, summed), or memory.
import { dbEnabled, sql } from "./db";

export const METER_KINDS = ["answers", "llm_in_chars", "llm_out_chars", "tts_chars", "tts_cached_chars", "stt_seconds"] as const;
export type MeterKind = (typeof METER_KINDS)[number];

/** A photo sent to the model is billed like this many characters of text (about 1,000 tokens). */
export const IMAGE_CHARS = 4000;
/** People speak about 14 characters a second (Hindi and English, conversational). */
export const SPOKEN_CHARS_PER_SEC = 14;

/** Rupees per unit, excluding GST. Sources: docs/ARCHITECTURE.md 7.3 (Sarvam card, checked 3 Nov 2026). */
export const DEFAULT_RATES: Record<MeterKind, number> = {
  answers: 0,
  // LLM: Rs 0.0825 per request of ~1.5k tokens in and 1k out (105b prices); ~4 characters a token.
  llm_in_chars: 0.0825 / 2500 / 4,
  llm_out_chars: 0.0825 / 2500 / 4,
  // TTS: Bulbul v3, Rs 3 per 1,000 characters.
  tts_chars: 3 / 1000,
  tts_cached_chars: 0,
  // STT: Rs 0.49 a minute.
  stt_seconds: 0.49 / 60,
};

export function costRates(): Record<MeterKind, number> {
  try {
    const o = JSON.parse(process.env.COST_RATES ?? "{}") as Partial<Record<MeterKind, unknown>>;
    const out = { ...DEFAULT_RATES };
    for (const k of METER_KINDS) if (typeof o[k] === "number" && (o[k] as number) >= 0) out[k] = o[k] as number;
    return out;
  } catch {
    return DEFAULT_RATES;
  }
}

const day = (d = new Date()) => d.toISOString().slice(0, 10);

export interface UsageRow {
  day: string;
  teacherId: string;
  student: string;
  kind: MeterKind;
  units: number;
}
const g = globalThis as { __brightorMeter?: UsageRow[] };
const mem: UsageRow[] = (g.__brightorMeter ??= []);

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists usage_meter (
      day date not null,
      teacher_id text not null,
      student text not null,
      kind text not null,
      units double precision not null default 0,
      primary key (day, teacher_id, student, kind)
    )`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export function resetMeterForTests(): void {
  mem.length = 0;
  capCache.clear();
  ready = null;
}

/** Add usage. Never throws (metering must not break an answer). */
export async function meter(teacherId: string, student: string, units: Partial<Record<MeterKind, number>>): Promise<void> {
  const entries = Object.entries(units).filter(([k, v]) => (METER_KINDS as readonly string[]).includes(k) && typeof v === "number" && Number.isFinite(v) && v > 0) as [MeterKind, number][];
  if (!entries.length) return;
  const d = day();
  const s = student.slice(0, 64);
  try {
    if (!dbEnabled()) {
      const next = addUsage(mem, d, teacherId, s, Object.fromEntries(entries));
      mem.splice(0, mem.length, ...next);
      return;
    }
    await ensureTable();
    for (const [kind, v] of entries)
      await sql()`insert into usage_meter (day, teacher_id, student, kind, units) values (${d}, ${teacherId}, ${s}, ${kind}, ${v})
        on conflict (day, teacher_id, student, kind) do update set units = usage_meter.units + excluded.units`;
  } catch (e) {
    console.warn("[meter]", (e as Error).message);
  }
}

/** Delete a student's usage rows (account deletion) or a teacher's (teacher deletion). */
export async function deleteMeterFor(opts: { students?: string[]; teacherId?: string }): Promise<void> {
  if (!dbEnabled()) {
    for (let i = mem.length - 1; i >= 0; i--) {
      const r = mem[i]!;
      if (opts.students?.includes(r.student) || (opts.teacherId && r.teacherId === opts.teacherId)) mem.splice(i, 1);
    }
    return;
  }
  await ensureTable();
  if (opts.students?.length) await sql()`delete from usage_meter where student = any(${opts.students})`;
  if (opts.teacherId) await sql()`delete from usage_meter where teacher_id = ${opts.teacherId}`;
}

export interface CostRow {
  teacherId: string;
  /** Students who got at least one answer in the period. */
  activeStudents: number;
  answers: number;
  units: Record<MeterKind, number>;
  /** Rupees, at the rates. */
  cost: number;
  costPerActiveStudent: number | null;
  /** Share of spoken characters served from the cache. */
  cacheHitRate: number | null;
}

/** Usage and cost per teacher (and "*" for all) between two days (inclusive), at the current rates. */
export async function costReport(from: string, to: string): Promise<CostRow[]> {
  let rows: UsageRow[];
  if (!dbEnabled()) rows = mem.filter((r) => r.day >= from && r.day <= to);
  else {
    await ensureTable();
    rows = (await sql()`select to_char(day, 'YYYY-MM-DD') as day, teacher_id, student, kind, units from usage_meter where day between ${from} and ${to}`).map((r) => ({
      day: String(r.day),
      teacherId: String(r.teacher_id),
      student: String(r.student),
      kind: String(r.kind) as MeterKind,
      units: Number(r.units),
    }));
  }
  return summarizeUsage(rows, costRates());
}

/** Pure: one usage entry added to a list of rows (the in-memory store's step; the database does the same with an upsert). */
export function addUsage(rows: readonly UsageRow[], day: string, teacherId: string, student: string, units: Partial<Record<MeterKind, number>>): UsageRow[] {
  const out = rows.map((r) => ({ ...r }));
  const s = student.slice(0, 64);
  for (const [k, v] of Object.entries(units)) {
    if (!(METER_KINDS as readonly string[]).includes(k) || typeof v !== "number" || !Number.isFinite(v) || v <= 0) continue;
    const row = out.find((r) => r.day === day && r.teacherId === teacherId && r.student === s && r.kind === k);
    if (row) row.units += v;
    else out.push({ day, teacherId, student: s, kind: k as MeterKind, units: v });
  }
  return out;
}

/** Pure: usage and cost per teacher, and "*" for all of them, at the given rates. Unit-tested and model-checked. */
export function summarizeUsage(rows: readonly UsageRow[], rates: Record<MeterKind, number>): CostRow[] {
  const build = (teacherId: string, list: readonly UsageRow[]): CostRow => {
    const units = Object.fromEntries(METER_KINDS.map((k) => [k, 0])) as Record<MeterKind, number>;
    const active = new Set<string>();
    for (const r of list) {
      units[r.kind] += r.units;
      if (r.kind === "answers" && r.units > 0) active.add(`${r.teacherId}|${r.student}`);
    }
    const cost = METER_KINDS.reduce((a, k) => a + units[k] * rates[k], 0);
    const spoken = units.tts_chars + units.tts_cached_chars;
    return {
      teacherId,
      activeStudents: active.size,
      answers: Math.round(units.answers),
      units,
      cost: Math.round(cost * 100) / 100,
      costPerActiveStudent: active.size ? Math.round((cost / active.size) * 100) / 100 : null,
      cacheHitRate: spoken ? Math.round((units.tts_cached_chars / spoken) * 1000) / 1000 : null,
    };
  };
  const byTeacher = new Map<string, UsageRow[]>();
  for (const r of rows) byTeacher.set(r.teacherId, [...(byTeacher.get(r.teacherId) ?? []), r]);
  return [build("*", rows), ...[...byTeacher.entries()].map(([t, l]) => build(t, l)).sort((a, b) => b.cost - a.cost)];
}

/** First and last day of the month containing `d` (UTC). */
export function monthRange(d = new Date()): { from: string; to: string } {
  const from = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const to = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { from: day(from), to: day(to) };
}

/**
 * The paid-speech budget per student per month (characters), from VOICE_CAP_CHARS. Off when unset or 0: today's
 * speech runs on a free tier, and a cap would only make the voice worse. Turn it on with paid speech; past it, the
 * student hears the browser's own voice (free) instead. 4,000 characters is about Rs 12 at Rs 3 per 1,000.
 */
export function voiceCapChars(): number {
  const n = Math.round(Number(process.env.VOICE_CAP_CHARS ?? 0));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const capCache = new Map<string, { at: number; used: number }>();
/** True when this student has used their paid speech for the month. Never throws (false on error). */
export async function overVoiceCap(teacherId: string, student: string, now = Date.now()): Promise<boolean> {
  const cap = voiceCapChars();
  if (!cap) return false;
  const key = `${teacherId}|${student}`;
  const hit = capCache.get(key);
  if (hit && now - hit.at < 60_000) return hit.used >= cap;
  try {
    const { from, to } = monthRange(new Date(now));
    let used: number;
    const s = student.slice(0, 64);
    if (!dbEnabled()) used = mem.filter((r) => r.teacherId === teacherId && r.student === s && r.kind === "tts_chars" && r.day >= from && r.day <= to).reduce((a, r) => a + r.units, 0);
    else {
      await ensureTable();
      const [r] = await sql()`select coalesce(sum(units), 0) as n from usage_meter where teacher_id = ${teacherId} and student = ${s} and kind = 'tts_chars' and day between ${from} and ${to}`;
      used = Number(r?.n ?? 0);
    }
    if (capCache.size > 5000) capCache.clear();
    capCache.set(key, { at: now, used });
    return used >= cap;
  } catch {
    return false;
  }
}
