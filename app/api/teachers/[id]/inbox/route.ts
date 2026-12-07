// The teacher's inbox (lib/server/teacher-inbox.ts). Owner only.
//   GET -> { asks, answers, done }
//   POST { id, action: "reply" | "correct" | "approve" | "dismiss", text? } -> { thread }
//   A reply or correction reaches the student; reply, correct and approve also teach the AI (a Q&A card).
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { addCards, deleteCardsByRef } from "@/lib/server/teacher-knowledge";
import { getThread, inbox, settleThread } from "@/lib/server/teacher-inbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const ACTION = { reply: "replied", correct: "corrected", approve: "approved", dismiss: "dismissed" } as const;

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "inbox");
  if (id instanceof Response) return id;
  try {
    return Response.json(await inbox(id), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[inbox]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "inbox");
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { id?: unknown; action?: unknown; text?: unknown } | null;
  const action = typeof b?.action === "string" && b.action in ACTION ? (b.action as keyof typeof ACTION) : null;
  if (typeof b?.id !== "string" || !action) return jsonError("bad_request", 400);
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 3000) : "";
  if ((action === "reply" || action === "correct") && text.length < 2) return jsonError("empty_reply", 400);
  try {
    const cur = await getThread(id, b.id);
    if (!cur) return jsonError("not_found", 404);
    const thread = await settleThread(id, cur.id, ACTION[action], text);
    if (!thread) return jsonError("not_found", 404);
    const ref = `thread:${cur.id}`;
    await deleteCardsByRef(id, ref);
    if (action !== "dismiss") {
      const body = action === "approve" ? cur.answer : text;
      const source = action === "reply" ? "reply" : action === "correct" ? "correction" : "approved";
      await addCards(id, [{ kind: "qa", topic: cur.topic, question: cur.question, body: body.slice(0, 1500), source }], ref);
    }
    return Response.json({ thread });
  } catch (e) {
    console.error("[inbox]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
