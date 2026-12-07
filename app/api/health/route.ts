// GET /api/health -> 200 { ok: true, ... } or 503 when a dependency the app needs is down. For uptime monitors:
// checks configuration and the database (a 1.5 s "select 1"); it never calls the paid AI or speech providers.
import { dbEnabled, sql } from "@/lib/server/db";
import { getProviderConfig } from "@/lib/server/llm";
import { sharedLimitConfigured } from "@/lib/server/shared-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const cfg = getProviderConfig();
  let db: "ok" | "down" | "off" = "off";
  if (dbEnabled()) {
    db = await Promise.race([
      sql()`select 1`.then(() => "ok" as const),
      new Promise<"down">((r) => setTimeout(() => r("down"), 1500)),
    ]).catch(() => "down" as const);
  }
  const ok = cfg.serverLLM && db !== "down";
  return Response.json(
    { ok, ai: cfg.serverLLM, speech: cfg.serverSTT && cfg.serverTTS, vision: cfg.vision, db, sharedLimits: sharedLimitConfigured() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
