import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { cookieValue, normalizeCode, signPilotCookie, verifyPilotCookie } from "../pilot-token";
import { setSqlForTests, type Row, type Sql } from "./db";
import { checkChatQuota, parseFeedback, recordUsage, resetPilotCache } from "./pilot";
import { POST as join } from "@/app/api/pilot/join/route";
import { GET as me } from "@/app/api/pilot/me/route";
import { POST as feedback } from "@/app/api/feedback/route";
import { GET as admin } from "@/app/api/admin/summary/route";
import { middleware } from "@/middleware";
import { resetRateLimits } from "./http";

const SECRET = "test-secret";
const student = (over: Row = {}): Row => ({ code: "VG-TEST", name: "Asha", active: true, daily_answer_cap: 3, monthly_avatar_min: 10, used_today: 0, ...over });

/** A tiny fake database: returns the student row for the lookup, records every other statement. */
function fakeDb(row: Row | null, log: { text: string; values: unknown[] }[] = []): Sql {
  return async (strings, ...values) => {
    const text = strings.join("?");
    log.push({ text, values });
    if (text.includes("from pilot_students s where")) return row ? [row] : [];
    if (text.includes("from pilot_students s") && text.includes("group by")) return [{ name: "Asha", code: "VG-TEST", answers: "2" }];
    if (text.includes("from feedback")) return [{ rating: -1, reason: "wrong" }];
    return [];
  };
}

beforeEach(() => {
  process.env.PILOT_MODE = "1";
  process.env.PILOT_SECRET = SECRET;
  process.env.ADMIN_TOKEN = "admin-secret";
  resetPilotCache();
  resetRateLimits();
});
afterEach(() => {
  setSqlForTests(null);
  for (const k of ["PILOT_MODE", "PILOT_SECRET", "ADMIN_TOKEN", "DATABASE_URL"]) delete process.env[k];
});

describe("pilot cookie", () => {
  it("signs and verifies, rejects tampering and other secrets", async () => {
    const c = await signPilotCookie("VG-ABC123", SECRET);
    expect(await verifyPilotCookie(c, SECRET)).toBe("VG-ABC123");
    expect(await verifyPilotCookie(c, "other")).toBeNull();
    expect(await verifyPilotCookie(c.replace("VG-ABC123", "VG-ZZZZZZ"), SECRET)).toBeNull();
    expect(await verifyPilotCookie("nodot", SECRET)).toBeNull();
  });
  it("normalises codes and reads cookies", () => {
    expect(normalizeCode(" vg-abc 123 ")).toBe("VG-ABC123");
    expect(normalizeCode("x")).toBeNull();
    expect(normalizeCode("drop table;")).toBeNull();
    expect(cookieValue("a=1; vg_pilot=XYZ.sig; b=2", "vg_pilot")).toBe("XYZ.sig");
    expect(cookieValue(null, "vg_pilot")).toBeNull();
  });
});

describe("daily answer limit", () => {
  it("allows under the cap, blocks at the cap, and counts new answers without another query", async () => {
    const log: { text: string; values: unknown[] }[] = [];
    setSqlForTests(fakeDb(student({ used_today: 1 }), log));
    expect((await checkChatQuota("VG-TEST")).ok).toBe(true);
    await recordUsage("VG-TEST", "chat");
    await recordUsage("VG-TEST", "chat");
    const q = await checkChatQuota("VG-TEST"); // 1 + 2 = 3 = cap
    expect(q).toMatchObject({ ok: false, reason: "daily_limit" });
    expect(log.filter((l) => l.text.includes("from pilot_students s where")).length).toBe(1); // cached
    expect(log.filter((l) => l.text.includes("insert into usage_events")).length).toBe(2);
  });
  it("rejects unknown and inactive students", async () => {
    setSqlForTests(fakeDb(null));
    expect(await checkChatQuota("VG-NONE")).toMatchObject({ ok: false, reason: "unknown" });
    resetPilotCache();
    setSqlForTests(fakeDb(student({ active: false })));
    expect(await checkChatQuota("VG-TEST")).toMatchObject({ ok: false, reason: "inactive" });
  });
  it("fails open when the database is down", async () => {
    setSqlForTests(async () => {
      throw new Error("db down");
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await checkChatQuota("VG-TEST")).ok).toBe(true);
  });
});

describe("routes", () => {
  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    new Request(`http://x${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

  it("join: a valid code sets a signed cookie; a wrong code is refused; pilot off is a no-op", async () => {
    setSqlForTests(fakeDb(student()));
    const ok = await join(post("/api/pilot/join", { code: "vg-test" }));
    expect(ok.status).toBe(200);
    const cookie = ok.headers.get("set-cookie")!;
    expect(cookie).toMatch(/^vg_pilot=VG-TEST\./);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    setSqlForTests(fakeDb(null));
    expect((await join(post("/api/pilot/join", { code: "VG-NOPE1" }))).status).toBe(401);
    expect((await join(post("/api/pilot/join", { code: "!!" }))).status).toBe(400);
    process.env.PILOT_MODE = "0";
    expect(await (await join(post("/api/pilot/join", { code: "x" }))).json()).toMatchObject({ pilot: false });
  });

  it("me: reports who is signed in", async () => {
    setSqlForTests(fakeDb(student({ used_today: 2 })));
    const c = await signPilotCookie("VG-TEST", SECRET);
    const res = await me(new Request("http://x/api/pilot/me", { headers: { cookie: `vg_pilot=${c}` } }));
    expect(await res.json()).toMatchObject({ pilot: true, ok: true, name: "Asha", usedToday: 2, dailyCap: 3 });
    expect(await (await me(new Request("http://x/api/pilot/me"))).json()).toMatchObject({ pilot: true, ok: false });
  });

  it("feedback: stores a report for the student set by the middleware, rejects bad ratings", async () => {
    const log: { text: string; values: unknown[] }[] = [];
    setSqlForTests(fakeDb(student(), log));
    const res = await feedback(post("/api/feedback", { rating: -1, reason: "wrong", question: "q", answer: "a", language: "hi-IN", mode: "text" }, { "x-pilot-student": "VG-TEST" }));
    expect(res.status).toBe(200);
    const ins = log.find((l) => l.text.includes("insert into feedback"))!;
    expect(ins.values[0]).toBe("VG-TEST");
    expect(ins.values).toContain("wrong");
    expect((await feedback(post("/api/feedback", { rating: 5 }))).status).toBe(400);
    expect(parseFeedback({ rating: 1, answer: "x".repeat(9000) })!.answer!.length).toBe(4000);
  });

  it("admin: needs the token", async () => {
    setSqlForTests(fakeDb(student()));
    expect((await admin(new Request("http://x/api/admin/summary"))).status).toBe(401);
    expect((await admin(new Request("http://x/api/admin/summary", { headers: { authorization: "Bearer nope" } }))).status).toBe(401);
    const ok = await admin(new Request("http://x/api/admin/summary", { headers: { authorization: "Bearer admin-secret" } }));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toHaveProperty("month");
  });
});

describe("middleware", () => {
  const req = (cookie?: string, extra: Record<string, string> = {}) =>
    new NextRequest("http://x/api/chat", { method: "POST", headers: { ...(cookie ? { cookie } : {}), ...extra } });

  it("passes everything through when the pilot is off", async () => {
    process.env.PILOT_MODE = "0";
    const res = await middleware(req());
    expect(res.status).toBe(200);
  });
  it("blocks without a valid cookie and lets a signed one through with the student header", async () => {
    expect((await middleware(req())).status).toBe(401);
    expect((await middleware(req("vg_pilot=VG-TEST.forged"))).status).toBe(401);
    const good = await signPilotCookie("VG-TEST", SECRET);
    const res = await middleware(req(`vg_pilot=${good}`, { "x-pilot-student": "VG-SPOOF1" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-request-x-pilot-student")).toBe("VG-TEST"); // the spoofed value is overwritten
  });
  it("is a 503 when the secret is missing", async () => {
    delete process.env.PILOT_SECRET;
    expect((await middleware(req())).status).toBe(503);
  });
});
