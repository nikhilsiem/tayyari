import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemorySimliUsage, setSimliUsageStore, simliCapMin } from "./usage";
import { mintSimliToken, simliConfigured, simliStudentId, SimliTokenError } from "./simli";
import { POST as sessionPost } from "@/app/api/simli/session/route";
import { POST as usagePost } from "@/app/api/simli/usage/route";

const KEY = "sk-test-secret-key-123";
const env = (o: Record<string, string | undefined>) => {
  for (const [k, v] of Object.entries(o)) v === undefined ? delete process.env[k] : (process.env[k] = v);
};
let prev: ReturnType<typeof setSimliUsageStore>;

beforeEach(() => {
  env({ SIMLI_API_KEY: undefined, SIMLI_FACE_ID: undefined, SIMLI_MONTHLY_CAP_MIN: undefined, PILOT_MODE: undefined });
  prev = setSimliUsageStore(new MemorySimliUsage());
});
afterEach(() => {
  setSimliUsageStore(prev);
  vi.unstubAllGlobals();
  env({ SIMLI_API_KEY: undefined, SIMLI_FACE_ID: undefined, SIMLI_MONTHLY_CAP_MIN: undefined });
});

const req = (path: string, body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://x${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });

describe("per-student monthly cap (default in-memory store)", () => {
  it("defaults to 10 minutes and honours SIMLI_MONTHLY_CAP_MIN", async () => {
    expect(simliCapMin()).toBe(10);
    env({ SIMLI_MONTHLY_CAP_MIN: "3" });
    expect(simliCapMin()).toBe(3);
    env({ SIMLI_MONTHLY_CAP_MIN: "junk" });
    expect(simliCapMin()).toBe(10);
  });

  it("counts seconds per student per month and stops at the cap", async () => {
    let now = new Date("2026-11-30T10:00:00Z");
    const u = new MemorySimliUsage(() => 10, () => now);
    expect(await u.canUseSimli("a")).toEqual({ ok: true, remainingMin: 10 });
    await u.recordSimliUsage("a", 270);
    expect((await u.canUseSimli("a")).remainingMin).toBe(5.5);
    await u.recordSimliUsage("a", 400); // over: remaining floors at 0
    expect(await u.canUseSimli("a")).toEqual({ ok: false, remainingMin: 0 });
    expect((await u.canUseSimli("b")).ok).toBe(true); // other students unaffected
    now = new Date("2026-12-01T00:00:01Z"); // new month: fresh allowance
    expect(await u.canUseSimli("a")).toEqual({ ok: true, remainingMin: 10 });
    await u.recordSimliUsage("a", -5);
    await u.recordSimliUsage("a", NaN);
    expect((await u.canUseSimli("a")).remainingMin).toBe(10);
  });

  it("does not open a session for the last few seconds", async () => {
    const u = new MemorySimliUsage(() => 1);
    await u.recordSimliUsage("a", 50);
    expect((await u.canUseSimli("a")).ok).toBe(false);
  });
});

describe("mintSimliToken", () => {
  it("posts the face id with the key in a header, bounds the session by minutes left", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1" });
    const f = vi.fn(async () => new Response(JSON.stringify({ session_token: "tok" }), { status: 200 }));
    const r = await mintSimliToken(95, f as unknown as typeof fetch);
    expect(r).toEqual({ sessionToken: "tok", maxSessionSec: 95 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.simli.ai/compose/token");
    expect((init.headers as Record<string, string>)["x-simli-api-key"]).toBe(KEY);
    const body = JSON.parse(init.body as string);
    expect(body.faceId).toBe("face-1");
    expect(body.maxSessionLength).toBe(95);
    expect(body.apiKey).toBeUndefined();
    expect((await mintSimliToken(9999, f as unknown as typeof fetch)).maxSessionSec).toBe(600);
  });

  it("maps upstream failures to token_failed without leaking the key", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1" });
    const f = vi.fn(async () => new Response("invalid face id", { status: 422 }));
    const err = await mintSimliToken(60, f as unknown as typeof fetch).catch((e) => e);
    expect(err).toBeInstanceOf(SimliTokenError);
    expect(JSON.stringify(err.message)).not.toContain(KEY);
  });
});

describe("POST /api/simli/session", () => {
  it("is 503 simli_unavailable without the two env vars (client keeps the canvas avatar)", async () => {
    expect(simliConfigured()).toBe(false);
    const res = await sessionPost(req("/api/simli/session"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("simli_unavailable");
    env({ SIMLI_API_KEY: KEY });
    expect((await sessionPost(req("/api/simli/session"))).status).toBe(503);
  });

  it("returns a token and the minutes left, and never the API key", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ session_token: "tok-abc" }), { status: 200 })));
    const res = await sessionPost(req("/api/simli/session", undefined, { "x-vigya-student": "stu-1" }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ sessionToken: "tok-abc", maxSessionSec: 600, remainingMin: 10 });
    expect(text).not.toContain(KEY);
    expect(text).not.toContain("face-1");
  });

  it("answers 402 cap_reached once the month's minutes are used, without calling Simli", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1", SIMLI_MONTHLY_CAP_MIN: "2" });
    const f = vi.fn(async () => new Response(JSON.stringify({ session_token: "t" }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    const h = { "x-vigya-student": "stu-cap" };
    const u = await usagePost(req("/api/simli/usage", { seconds: 125 }, h));
    expect((await u.json()).remainingMin).toBe(0);
    const res = await sessionPost(req("/api/simli/session", undefined, h));
    expect(res.status).toBe(402);
    expect(await res.json()).toMatchObject({ error: "cap_reached", remainingMin: 0 });
    expect(f).not.toHaveBeenCalled();
  });

  it("bounds the session by the minutes left", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1", SIMLI_MONTHLY_CAP_MIN: "2" });
    const f = vi.fn(async () => new Response(JSON.stringify({ session_token: "t" }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    const h = { "x-vigya-student": "stu-bound" };
    await usagePost(req("/api/simli/usage", { seconds: 60 }, h));
    const j = await (await sessionPost(req("/api/simli/session", undefined, h))).json();
    expect(j.maxSessionSec).toBe(60);
  });

  it("is 502 simli_error when Simli refuses", async () => {
    env({ SIMLI_API_KEY: KEY, SIMLI_FACE_ID: "face-1" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no minutes left", { status: 402 })));
    const res = await sessionPost(req("/api/simli/session", undefined, { "x-vigya-student": "stu-err" }));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toBe("simli_error");
  });
});

describe("POST /api/simli/usage", () => {
  it("validates the body and clamps a single report", async () => {
    expect((await usagePost(req("/api/simli/usage", { seconds: "x" }))).status).toBe(400);
    expect((await usagePost(req("/api/simli/usage", { seconds: -3 }))).status).toBe(400);
    expect((await usagePost(new Request("http://x/api/simli/usage", { method: "POST", body: "nope" }))).status).toBe(400);
    const h = { "x-vigya-student": "stu-clamp" };
    const j = await (await usagePost(req("/api/simli/usage", { seconds: 100000 }, h))).json();
    expect(j.remainingMin).toBe(0); // clamped to 900 s = 15 min, which is over the 10 min cap
  });
});

describe("student id", () => {
  it("trusts the pilot header only in pilot mode", () => {
    const r = new Request("http://x", { headers: { "x-pilot-student": "CODE1", "x-vigya-student": "anon" } });
    expect(simliStudentId(r, "1.2.3.4")).toBe("s:anon");
    env({ PILOT_MODE: "1" });
    expect(simliStudentId(r, "1.2.3.4")).toBe("p:CODE1");
    env({ PILOT_MODE: undefined });
    expect(simliStudentId(new Request("http://x"), "1.2.3.4")).toBe("ip:1.2.3.4");
  });
});
