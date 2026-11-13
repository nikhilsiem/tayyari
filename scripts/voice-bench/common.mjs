// Shared helpers for the voice benchmarks. Run with:
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node --no-warnings --env-file=.env scripts/voice-bench/<x>.mjs
// Never prints keys. Calls are sequential (Gnani allows one active request per account).
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const OUT = join(HERE, "out");
mkdirSync(OUT, { recursive: true });

export const GNANI_KEY = process.env.GNANI_API_KEY?.trim();
export const GROQ_KEY = process.env.REASONING_API_KEY?.trim();
export const GROQ_BASE = (process.env.REASONING_API_BASE?.trim() || "https://api.groq.com/openai/v1").replace(/\/$/, "");
export const GNANI = "https://api.vachana.ai";
export const VOICE = process.env.GNANI_TTS_VOICE?.trim() || "Vasudha";

export const now = () => performance.now();
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const median = (a) => {
  const s = [...a].filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
};
export const fmt = (ms) => (Number.isFinite(ms) ? (ms / 1000).toFixed(2) + "s" : "n/a");

export function ttsBody(text, language, container = "wav", extra = {}) {
  const audio_config = { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container, ...extra };
  return { text, voice: VOICE, model: "timbre-v3.0", language, speed: 1.0, audio_config };
}

/** Normalised word-overlap (multiset F1-ish: matched / max(ref, hyp)) between a reference and a hypothesis. */
export function norm(s) {
  return s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[\p{P}\p{S}।॥]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}
export function overlap(ref, hyp) {
  const r = norm(ref);
  const h = norm(hyp);
  if (!r.length) return 0;
  const bag = new Map();
  for (const w of h) bag.set(w, (bag.get(w) ?? 0) + 1);
  let m = 0;
  for (const w of r) if ((bag.get(w) ?? 0) > 0) { m++; bag.set(w, bag.get(w) - 1); }
  return m / Math.max(r.length, h.length);
}
