// Browser-only: fetch and cache GET /api/config.
import type { ProviderConfig } from "../types";

export const NO_SERVER: ProviderConfig = { serverLLM: false, serverSTT: false, serverTTS: false, vision: false };

let cached: Promise<ProviderConfig> | null = null;

/** Which server providers exist. Never rejects: on any error it reports everything as unavailable. */
export function getConfig(refresh = false): Promise<ProviderConfig> {
  if (!cached || refresh) {
    cached = fetch("/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<ProviderConfig>) : NO_SERVER))
      .then((c) => ({ ...NO_SERVER, ...c }))
      .catch(() => {
        cached = null; // offline: retry next time
        return NO_SERVER;
      });
  }
  return cached;
}
