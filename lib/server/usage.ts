// Per-student monthly cap on hosted-avatar (Simli) minutes. The store is injectable: the default keeps
// counters in memory (fine for dev and a single warm instance; it resets on deploy and is per
// serverless instance), and production swaps in a database-backed store with setSimliUsageStore().
//
//   setSimliUsageStore({ canUseSimli: async (id) => ..., recordSimliUsage: async (id, sec) => ... });
//
// Env SIMLI_MONTHLY_CAP_MIN (default 10) is the per-student cap for the default store.

import { dbEnabled } from "./db";
import { PilotSimliUsage } from "./pilot-usage";

export interface SimliUsageStore {
  /** May this student start another Simli session? remainingMin is what is left this month. */
  canUseSimli(studentId: string): Promise<{ ok: boolean; remainingMin: number }>;
  /** Add `seconds` of connected time to this student's month. */
  recordSimliUsage(studentId: string, seconds: number): Promise<void>;
}

export const DEFAULT_SIMLI_CAP_MIN = 10;
/** Below this many seconds left a new session is not worth opening (connect time alone eats it). */
export const MIN_SESSION_SEC = 15;

export function simliCapMin(): number {
  const n = Number(process.env.SIMLI_MONTHLY_CAP_MIN);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_SIMLI_CAP_MIN;
}

const monthKey = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

/** In-memory dev counter. `now` is injectable for tests. */
export class MemorySimliUsage implements SimliUsageStore {
  private sec = new Map<string, number>();
  constructor(
    private capMin: () => number = simliCapMin,
    private now: () => Date = () => new Date(),
  ) {}

  private key(id: string) {
    return `${monthKey(this.now())}:${id}`;
  }

  async canUseSimli(studentId: string) {
    const used = this.sec.get(this.key(studentId)) ?? 0;
    const remainingSec = Math.max(0, this.capMin() * 60 - used);
    return { ok: remainingSec >= MIN_SESSION_SEC, remainingMin: Math.round((remainingSec / 60) * 10) / 10 };
  }

  async recordSimliUsage(studentId: string, seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const k = this.key(studentId);
    if (this.sec.size > 20_000) this.sec.clear(); // dev counter: never grow without bound
    this.sec.set(k, (this.sec.get(k) ?? 0) + seconds);
  }
}

let store: SimliUsageStore | null = null;
const memory = new MemorySimliUsage();

/** Pilot mode with a database: the cap lives in Neon (shared by every server instance). Otherwise the dev counter. */
function active(): SimliUsageStore {
  if (store) return store;
  if (process.env.PILOT_MODE === "1" && dbEnabled()) return (pilotStore ??= new PilotSimliUsage());
  return memory;
}
let pilotStore: SimliUsageStore | null = null;

/** Replace the store (tests). Returns the previous one. */
export function setSimliUsageStore(s: SimliUsageStore | null): SimliUsageStore {
  const prev = active();
  store = s;
  return prev;
}

export const canUseSimli = (studentId: string) => active().canUseSimli(studentId);
export const recordSimliUsage = (studentId: string, seconds: number) => active().recordSimliUsage(studentId, seconds);
