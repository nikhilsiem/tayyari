import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "./http";
import { sharedRateLimit } from "./shared-limit";

beforeEach(() => {
  resetRateLimits();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});
afterEach(() => vi.unstubAllGlobals());

const redis = (count: number) => vi.fn(async () => Response.json([{ result: count }, { result: 1 }]));

describe("sharedRateLimit", () => {
  it("without Redis behaves like the per-instance bucket", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await sharedRateLimit("a", 60, 2)).toBe(true);
    expect(await sharedRateLimit("a", 60, 2)).toBe(true);
    expect(await sharedRateLimit("a", 60, 2)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("refuses when other instances already used this minute's allowance", async () => {
    Object.assign(process.env, { UPSTASH_REDIS_REST_URL: "https://r.upstash.io/", UPSTASH_REDIS_REST_TOKEN: "t" });
    vi.stubGlobal("fetch", redis(21));
    expect(await sharedRateLimit("chat:1.2.3.4", 20, 10)).toBe(false);
    vi.stubGlobal("fetch", redis(20));
    expect(await sharedRateLimit("chat:5.6.7.8", 20, 10)).toBe(true);
  });
  it("sends one INCR + EXPIRE pipeline keyed by minute", async () => {
    Object.assign(process.env, { UPSTASH_REDIS_REST_URL: "https://r.upstash.io/", UPSTASH_REDIS_REST_TOKEN: "t" });
    const fetchMock = redis(1);
    vi.stubGlobal("fetch", fetchMock);
    await sharedRateLimit("k", 5, 5, 120_000);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://r.upstash.io/pipeline");
    expect(JSON.parse(init.body as string)).toEqual([["INCR", "rl:k:2"], ["EXPIRE", "rl:k:2", "70"]]);
  });
  it("fails open when Redis errors", async () => {
    Object.assign(process.env, { UPSTASH_REDIS_REST_URL: "https://r.upstash.io", UPSTASH_REDIS_REST_TOKEN: "t" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await sharedRateLimit("k", 5)).toBe(true);
  });
});
