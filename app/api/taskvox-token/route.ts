// Mints a short-lived TaskVox web-call token. The API key never reaches the browser.
// Optional provider: set TASKVOX_API_KEY and TASKVOX_AGENT_ID to enable "Live call with Vigya".
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TASKVOX_TOKEN_URL = "https://taskvox.in/api/calls/web/token";

export async function GET() {
  return POST();
}

export async function POST() {
  const apiKey = process.env.TASKVOX_API_KEY;
  const agentId = process.env.TASKVOX_AGENT_ID;
  if (!apiKey || !agentId) {
    return Response.json({ error: "taskvox_not_configured" }, { status: 503 });
  }
  try {
    const res = await fetch(TASKVOX_TOKEN_URL, {
      method: "POST",
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ agentId }),
      cache: "no-store",
    });
    if (!res.ok) {
      return Response.json({ error: "taskvox_upstream", status: res.status }, { status: 502 });
    }
    const data = (await res.json()) as { token: string; ws_url: string; expires_in: number };
    return Response.json(
      { token: data.token, ws_url: data.ws_url, expires_in: data.expires_in },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "taskvox_unreachable" }, { status: 502 });
  }
}
