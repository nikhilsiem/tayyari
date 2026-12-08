// Usage and cost arithmetic, as pure functions with no imports (the meter in lib/server/cost-meter.ts stores the rows).
// Properties (verify/cost.check.mjs): the cost is the sum of units times rate per kind; active students are those with
// at least one answer; usage that is zero, negative, not finite or of an unknown kind is ignored.

export const METER_KINDS = ["answers", "llm_in_chars", "llm_out_chars", "tts_chars", "tts_cached_chars", "stt_seconds"] as const;
export type MeterKind = (typeof METER_KINDS)[number];

export interface UsageRow {
  day: string;
  teacherId: string;
  student: string;
  kind: MeterKind;
  units: number;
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
