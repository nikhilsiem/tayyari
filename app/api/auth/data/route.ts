// The signed-in student's synced data.
// GET -> { conversations?, progress?, prefs? }.  PUT { kind, data } -> stores one kind (the browser merges first).
import { clientIp, jsonError, rateLimit, tooManyRequests } from "@/lib/server/http";
import { sessionFrom } from "@/lib/session-token";
import { accountState } from "@/lib/server/accounts";
import { DATA_KINDS, DATA_LIMITS, getAccountData, putAccountData, type DataKind } from "@/lib/server/account-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

/** Only an account in good standing: for a student under 18 that means a parent agreed to storing their data. */
async function who(req: Request): Promise<string | Response> {
  const s = await sessionFrom(req);
  if (!s) return jsonError("login_required", 401);
  const st = await accountState(s.accountId);
  if (!st) return jsonError("login_required", 401);
  if (st.status !== "ok") return jsonError(st.status === "consent" ? "consent_required" : "profile_required", 403);
  return st.account.id;
}

export async function GET(req: Request): Promise<Response> {
  if (!rateLimit(`data:${clientIp(req)}`, 30, 20)) return tooManyRequests();
  try {
    const id = await who(req);
    if (typeof id !== "string") return id;
    return Response.json(await getAccountData(id), { headers: noStore });
  } catch (e) {
    console.error("[auth/data GET]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function PUT(req: Request): Promise<Response> {
  if (!rateLimit(`data-put:${clientIp(req)}`, 30, 20)) return tooManyRequests();
  if (Number(req.headers.get("content-length") ?? 0) > 2_100_000) return jsonError("body_too_large", 413);
  const text = await req.text();
  if (text.length > 2_100_000) return jsonError("body_too_large", 413);
  let body: { kind?: unknown; data?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return jsonError("invalid_json", 400);
  }
  if (!DATA_KINDS.includes(body.kind as DataKind) || body.data === undefined || body.data === null || typeof body.data !== "object") return jsonError("invalid_data", 400);
  const kind = body.kind as DataKind;
  if (JSON.stringify(body.data).length > DATA_LIMITS[kind]) return jsonError("too_large", 413);
  try {
    const id = await who(req);
    if (typeof id !== "string") return id;
    await putAccountData(id, kind, body.data);
    return Response.json({ ok: true }, { headers: noStore });
  } catch (e) {
    console.error("[auth/data PUT]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
