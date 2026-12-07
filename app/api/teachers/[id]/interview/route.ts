// The setup interview (docs/TWIN_PLAN.md phase 2). Owner only.
//   GET -> { answers: { [qid]: text } }
//   POST { qid, answer } -> { cards, usedModel }: saves the answer, replaces the cards made from it before.
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { later } from "@/lib/server/later";
import { addCards, deleteCardsByRef } from "@/lib/server/teacher-knowledge";
import { reviewNewCards } from "@/lib/server/twin-review";
import { getTeacher } from "@/lib/server/teachers";
import { extractCards } from "@/lib/server/twin-extract";
import { interviewAnswers, saveInterviewAnswer } from "@/lib/server/twin-interview";
import { INTERVIEW, interviewAsk } from "@/lib/twin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "interview");
  if (id instanceof Response) return id;
  try {
    return Response.json({ answers: await interviewAnswers(id) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[interview]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "interview", 12);
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { qid?: unknown; answer?: unknown } | null;
  const q = INTERVIEW.find((x) => x.id === b?.qid);
  const answer = typeof b?.answer === "string" ? b.answer.trim() : "";
  if (!q) return jsonError("bad_question", 400);
  if (answer.length < 3) return jsonError("empty_answer", 400);
  if (answer.length > 8000) return jsonError("too_long", 413);
  try {
    const t = await getTeacher(id);
    const subject = t?.subjects[0] ?? "science";
    await saveInterviewAnswer(id, q.id, answer);
    const { cards, usedModel } = await extractCards(answer, { question: interviewAsk(q, subject), yields: q.yields, teacherName: t?.name ?? "the teacher", subjects: t?.subjects ?? [] }, "interview");
    const ref = `interview:${q.id}`;
    await deleteCardsByRef(id, ref);
    // The AI's reading of the answer starts unchecked; without a model the card is the teacher's words as spoken.
    const added = await addCards(id, usedModel ? cards : cards.map((c) => ({ ...c, checked: true })), ref);
    if (usedModel) later("twin-review", () => reviewNewCards(id, added));
    return Response.json({ cards: added, usedModel });
  } catch (e) {
    console.error("[interview]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
