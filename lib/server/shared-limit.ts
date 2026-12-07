// Rate limits shared by every server instance, so one user spread over many serverless instances still hits one
// limit. Uses Upstash Redis over HTTPS (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN) with a fixed one-minute
// window. Not configured, slow (over 300 ms) or failing: the request is allowed, and the per-instance token bucket in
// http.ts still applies. A limit must never be the reason a student gets no answer.
import { rateLimit } from "./http";

const TIMEOUT_MS = 300;

function upstash(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

export function sharedLimitConfigured(): boolean {
  return !!upstash();
}

/** Requests counted in this minute for `key` across all instances, or null when the shared store is unavailable. */
async function countThisMinute(key: string, now: number): Promise<number | null> {
  const cfg = upstash();
  if (!cfg) return null;
  const k = `rl:${key}:${Math.floor(now / 60_000)}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", k], ["EXPIRE", k, "70"]]),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const out = (await res.json()) as { result?: unknown }[];
    const n = Number(out?.[0]?.result);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * The per-instance token bucket first (free, no network), then the shared per-minute count.
 * Across all instances one key may make at most max(perMinute, burst) requests in a calendar minute; the local bucket
 * keeps the longer-term rate.
 */
export async function sharedRateLimit(key: string, perMinute: number, burst = perMinute, now = Date.now()): Promise<boolean> {
  if (!rateLimit(key, perMinute, burst)) return false;
  const n = await countThisMinute(key, now);
  return n === null || n <= Math.max(1, Math.ceil(Math.max(perMinute, burst)));
}
