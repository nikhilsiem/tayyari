// Spoken-audio cache for voice replies. A voice reply is spoken one sentence at a time (/api/tts/stream);
// sentences that come back often (greetings, "Good question", "Let's check your units", common definitions) are
// served from here instead of paying the speech provider again, and they start playing at once.
//   key: sha256 of provider | voice | language | normalised text
//   two levels: a small in-memory LRU per server instance, then Neon (table tts_cache) shared by all
//   only short sentences (<= 300 characters) and complete audio (<= 400 KB) are stored
//   the table is pruned to TTS_CACHE_MAX_MB (default 150 MB: Neon's free plan holds 0.5 GB), least recently used first
// Off with TTS_CACHE=0. Every failure here falls back to the provider: the cache must never stop a voice call.
import { createHash } from "node:crypto";
import { dbEnabled, sql } from "./db";

export const TTS_CACHE_MAX_CHARS = 300;
const MAX_AUDIO_BYTES = 400_000;
const MEM_MAX_BYTES = 16_000_000;

export interface CachedAudio {
  audio: Uint8Array;
  contentType: string;
}

export const ttsCacheOn = () => process.env.TTS_CACHE !== "0";
const maxDbBytes = () => (Number(process.env.TTS_CACHE_MAX_MB) || 150) * 1_000_000;

/** Same words, same voice: same key. Case, spacing and trailing spaces do not matter; punctuation does (it changes the speech). */
export function ttsKey(provider: string, voice: string, lang: string, text: string): string {
  const norm = text.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
  return createHash("sha256").update(`${provider}|${voice}|${lang}|${norm}`).digest("base64url");
}

// ---------------------------------------------------------------- in memory (per instance)
const g = globalThis as { __brightorTtsMem?: Map<string, CachedAudio> };
const mem = (g.__brightorTtsMem ??= new Map<string, CachedAudio>());
let memBytes = 0;
function memGet(key: string): CachedAudio | null {
  const v = mem.get(key);
  if (!v) return null;
  mem.delete(key); // move to the newest end
  mem.set(key, v);
  return v;
}
function memSet(key: string, v: CachedAudio): void {
  if (mem.has(key)) return;
  mem.set(key, v);
  memBytes += v.audio.byteLength;
  for (const [k, old] of mem) {
    if (memBytes <= MEM_MAX_BYTES) break;
    mem.delete(k);
    memBytes -= old.audio.byteLength;
  }
}

// ---------------------------------------------------------------- Neon
let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists tts_cache (
      key text primary key,
      content_type text not null,
      audio bytea not null,
      bytes int not null,
      hits int not null default 0,
      created_at timestamptz not null default now(),
      last_hit timestamptz not null default now()
    )`;
    await sql()`create index if not exists tts_cache_last_hit on tts_cache (last_hit)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export const stats = { hits: 0, misses: 0, stored: 0 };
export function resetTtsCacheForTests(): void {
  mem.clear();
  memBytes = 0;
  ready = null;
  stats.hits = stats.misses = stats.stored = 0;
}

/** The cached audio, or null. Gives up after 250 ms so a slow database never delays speech. */
export async function ttsCacheGet(key: string): Promise<CachedAudio | null> {
  const m = memGet(key);
  if (m) {
    stats.hits++;
    return m;
  }
  if (!dbEnabled()) {
    stats.misses++;
    return null;
  }
  try {
    const hit = await Promise.race([
      (async () => {
        await ensureTable();
        const rows = await sql()`update tts_cache set hits = hits + 1, last_hit = now() where key = ${key} returning content_type, audio`;
        const r = rows[0];
        if (!r) return null;
        const audio = toBytes(r.audio);
        return audio ? { audio, contentType: String(r.content_type) } : null;
      })(),
      new Promise<null>((res) => setTimeout(() => res(null), 250)),
    ]);
    if (hit) {
      memSet(key, hit);
      stats.hits++;
      return hit;
    }
  } catch (e) {
    console.warn("[tts-cache] get failed:", (e as Error).message);
  }
  stats.misses++;
  return null;
}

/** Store complete audio. Called after the response has been sent (next/server after()). */
export async function ttsCachePut(key: string, v: CachedAudio): Promise<void> {
  if (!v.audio.byteLength || v.audio.byteLength > MAX_AUDIO_BYTES) return;
  memSet(key, v);
  stats.stored++;
  if (!dbEnabled()) return;
  try {
    await ensureTable();
    await sql()`insert into tts_cache (key, content_type, audio, bytes) values (${key}, ${v.contentType}, ${Buffer.from(v.audio)}, ${v.audio.byteLength})
      on conflict (key) do nothing`;
    // Prune now and then (about 1 store in 50): drop the least recently used beyond the size cap.
    if (Math.random() < 0.02) await prune();
  } catch (e) {
    console.warn("[tts-cache] put failed:", (e as Error).message);
  }
}

async function prune(): Promise<void> {
  const rows = await sql()`select coalesce(sum(bytes), 0) as total from tts_cache`;
  const over = Number(rows[0]?.total ?? 0) - maxDbBytes();
  if (over <= 0) return;
  await sql()`delete from tts_cache where key in (
    select key from (select key, sum(bytes) over (order by last_hit asc, key) as running from tts_cache) t where running <= ${over + 1_000_000}
  )`;
}

function toBytes(v: unknown): Uint8Array | null {
  if (v instanceof Uint8Array) return v;
  if (typeof v === "string") {
    // Postgres bytea over HTTP arrives as "\x" + hex.
    if (v.startsWith("\\x")) return Uint8Array.from(Buffer.from(v.slice(2), "hex"));
    return Uint8Array.from(Buffer.from(v, "base64"));
  }
  return null;
}

/**
 * Wraps a provider's audio stream: the student gets the bytes as they arrive, and once the stream ends
 * normally the whole audio is handed to `onComplete` (for ttsCachePut). An aborted or failed stream is not stored.
 */
export function teeForCache(body: ReadableStream<Uint8Array>, onComplete: (audio: Uint8Array) => void, onAbandon: () => void = () => undefined): ReadableStream<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  let tooBig = false;
  const reader = body.getReader();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          if (tooBig || !size) onAbandon();
          if (!tooBig && size) {
            const all = new Uint8Array(size);
            let o = 0;
            for (const c of chunks) {
              all.set(c, o);
              o += c.byteLength;
            }
            onComplete(all);
          }
          return;
        }
        if (!tooBig) {
          size += value.byteLength;
          if (size > MAX_AUDIO_BYTES) {
            tooBig = true;
            chunks.length = 0;
          } else chunks.push(value);
        }
        controller.enqueue(value);
      } catch (e) {
        onAbandon();
        controller.error(e);
      }
    },
    cancel(reason) {
      tooBig = true;
      onAbandon();
      void reader.cancel(reason);
    },
  });
}
