// The teacher's inbox (lib/server/teacher-inbox.ts). Owner only.
//   GET -> { asks, held, answers, done }; GET ?counts=1 -> { held, asks } as numbers (the banner polls this: no photos)
//   POST { id, action: "reply" | "correct" | "approve" | "dismiss", text?, scope?: "all" | "student" } -> { thread }
//   A reply or correction reaches the student. With scope "all" (the default) reply, correct and approve also teach
//   the AI for everyone (a Q&A card, checked in the background); with "student" the words go into that student's
//   memory only. A correction counts against the cards the wrong answer used.
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { later } from "@/lib/server/later";
import { addStudentNote } from "@/lib/server/student-memory";
import { addCards, bumpMisses, deleteCardsByRef } from "@/lib/server/teacher-knowledge";
import { reviewNewCards } from "@/lib/server/twin-review";
import { getThread, inbox, settleThread } from "@/lib/server/teacher-inbox";
import { ThreadRuleError } from "@/lib/thread-flow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const ACTION = { reply: "replied", correct: "corrected", approve: "approved", dismiss: "dismissed" } as const;

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "inbox");
  if (id instanceof Response) return id;
  try {
    const box = await inbox(id);
    if (new URL(req.url).searchParams.get("counts") === "1") return Response.json({ held: box.held.length, asks: box.asks.length }, { headers: { "Cache-Control": "no-store" } });
    // Sent and checked threads carry no photo (cleared when settled); the lists the tutor acts on do.
    return Response.json(box, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[inbox]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "inbox");
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { id?: unknown; action?: unknown; text?: unknown; scope?: unknown } | null;
  const action = typeof b?.action === "string" && b.action in ACTION ? (b.action as keyof typeof ACTION) : null;
  if (typeof b?.id !== "string" || !action) return jsonError("bad_request", 400);
  const text = typeof b.text === "string" ? b.text.trim().slice(0, 3000) : "";
  const onlyStudent = b.scope === "student" && (action === "reply" || action === "correct");
  if ((action === "reply" || action === "correct") && !text) return jsonError("empty_reply", 400);
  try {
    const cur = await getThread(id, b.id);
    if (!cur) return jsonError("not_found", 404);
    let thread;
    try {
      thread = await settleThread(id, cur.id, action, text);
    } catch (e) {
      // Not allowed by the thread rules (lib/thread-flow.ts), e.g. dismissing an answer a student is waiting for.
      if (e instanceof ThreadRuleError) return jsonError(e.code, e.code === "already_settled" ? 409 : 400);
      throw e;
    }
    if (!thread) return jsonError("not_found", 404);
    const ref = `thread:${cur.id}`;
    await deleteCardsByRef(id, ref);
    if (action === "correct") await bumpMisses(id, cur.cards);
    if (onlyStudent) await addStudentNote(id, cur.student, `About "${cur.question.slice(0, 120)}": ${text}`);
    else if (action !== "dismiss") {
      const body = action === "approve" ? cur.answer : text;
      const source = action === "reply" ? "reply" : action === "correct" ? "correction" : "approved";
      const added = await addCards(id, [{ kind: "qa", topic: cur.topic, question: cur.question, body: body.slice(0, 1500), source }], ref);
      later("twin-review", () => reviewNewCards(id, added));
    }
    return Response.json({ thread });
  } catch (e) {
    console.error("[inbox]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
