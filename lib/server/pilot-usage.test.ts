import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setSqlForTests, type Sql } from "./db";
import { resetPilotCache } from "./pilot";
import { PilotSimliUsage } from "./pilot-usage";
import { canUseSimli, recordSimliUsage } from "./usage";

const fake = (usedSec: number, cap = 10, active = true, log: string[] = []): Sql => async (strings, ...values) => {
  const text = strings.join("?");
  log.push(`${text.slice(0, 40)}|${values.join(",")}`);
  if (text.includes("from pilot_students s where")) return [{ code: "VG-T", name: "A", active, daily_answer_cap: 30, monthly_avatar_min: cap, used_today: 0 }];
  if (text.includes("'avatar_sec'")) return [{ sec: usedSec }];
  return [];
};

beforeEach(() => resetPilotCache());
afterEach(() => {
  setSqlForTests(null);
  delete process.env.PILOT_MODE;
});

describe("PilotSimliUsage", () => {
  it("reports the minutes left against the student's monthly cap", async () => {
    setSqlForTests(fake(180)); // 3 of 10 minutes used
    expect(await new PilotSimliUsage().canUseSimli("p:VG-T")).toEqual({ ok: true, remainingMin: 7 });
  });
  it("blocks when under 15 seconds are left, for inactive students, and for non-pilot ids", async () => {
    setSqlForTests(fake(595));
    expect((await new PilotSimliUsage().canUseSimli("p:VG-T")).ok).toBe(false);
    resetPilotCache();
    setSqlForTests(fake(0, 10, false));
    expect((await new PilotSimliUsage().canUseSimli("p:VG-T")).ok).toBe(false);
    expect((await new PilotSimliUsage().canUseSimli("ip:1.2.3.4")).ok).toBe(false);
  });
  it("denies the avatar when the database errors (it costs money)", async () => {
    setSqlForTests(async () => {
      throw new Error("down");
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await new PilotSimliUsage().canUseSimli("p:VG-T")).toEqual({ ok: false, remainingMin: 0 });
  });
  it("records whole seconds as usage events, and the default store switches to it in pilot mode", async () => {
    const log: string[] = [];
    setSqlForTests(fake(0, 10, true, log));
    process.env.PILOT_MODE = "1";
    await recordSimliUsage("p:VG-T", 42.6);
    expect(log.some((l) => l.includes("insert into usage_events") && l.endsWith("VG-T,avatar_sec,43"))).toBe(true);
    expect(await canUseSimli("p:VG-T")).toMatchObject({ ok: true });
  });
});
