// Simli minute cap backed by the pilot database (per student, per calendar month in India time).
// A database error DENIES the hosted avatar (it costs real money); the canvas avatar takes over.
import { dbEnabled } from "./db";
import { avatarSecondsThisMonth, getStudent, recordUsage } from "./pilot";
import { MIN_SESSION_SEC, type SimliUsageStore } from "./usage";

const codeOf = (id: string): string | null => (id.startsWith("p:") ? id.slice(2) : null);

export class PilotSimliUsage implements SimliUsageStore {
  async canUseSimli(studentId: string) {
    const code = codeOf(studentId);
    if (!code || !dbEnabled()) return { ok: false, remainingMin: 0 };
    try {
      const s = await getStudent(code);
      if (!s || !s.active) return { ok: false, remainingMin: 0 };
      const remainingSec = Math.max(0, s.avatarMinCap * 60 - (await avatarSecondsThisMonth(code)));
      return { ok: remainingSec >= MIN_SESSION_SEC, remainingMin: Math.round((remainingSec / 60) * 10) / 10 };
    } catch (e) {
      console.error("[pilot-usage] cap lookup failed, denying avatar:", (e as Error).message);
      return { ok: false, remainingMin: 0 };
    }
  }

  async recordSimliUsage(studentId: string, seconds: number) {
    const code = codeOf(studentId);
    if (code && Number.isFinite(seconds) && seconds > 0) await recordUsage(code, "avatar_sec", Math.round(seconds));
  }
}
