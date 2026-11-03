import type { ProviderConfig } from "@/lib/types";
import { getProviderConfig } from "@/lib/server/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/config: which server-side providers are configured (never exposes keys). */
export function GET(): Response {
  const config: ProviderConfig = getProviderConfig();
  return Response.json(config, { headers: { "Cache-Control": "no-store" } });
}
