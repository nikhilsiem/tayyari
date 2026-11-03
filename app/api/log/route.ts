// Receives voice-call diagnostics from clients opened with ?debug=1 and writes them to the server log.
import { clientIp, rateLimit } from "@/lib/server/http";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`log:${clientIp(req)}`, 60, 20)) return new Response(null, { status: 429 });
  try {
    const body = (await req.json()) as { sid?: string; ua?: string; events?: { t: number; e: string; d?: string }[] };
    const events = (body.events ?? []).slice(0, 50).map((x) => `${x.t} ${String(x.e).slice(0, 40)}${x.d ? ` ${String(x.d).slice(0, 120)}` : ""}`);
    console.info(`[vdebug ${String(body.sid).slice(0, 8)}] ${String(body.ua)}\n${events.join("\n")}`);
  } catch {
    /* ignore malformed */
  }
  return new Response(null, { status: 204 });
}
