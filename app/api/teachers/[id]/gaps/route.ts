// Teach the gaps (lib/gaps.ts gapQueue). Owner only.
//   GET -> { gaps: GapItem[] }: students' questions of the last 30 days answered without the tutor's own notes,
//          asked by the most students first, minus the ones whose cards exist (ref = the gap's key).
//   POST { question, answer } -> { key, cards, usedModel }: the tutor's answer becomes cards (ref = the gap's key);
//          a second answer to the same question replaces the first one's cards.
// The tutor's words are also kept with the interview answers (teacher_interview, qid = the gap's key); both are deleted
// with the teacher. The only student text stored is the question as shown (lib/gaps.ts gapShown: no emails, phone
// numbers or "my name is X"), anonymous and cut to 240 letters.
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { later } from "@/lib/server/later";
import { addCards, cardIdsByRef, deleteCard, listCards } from "@/lib/server/teacher-knowledge";
import { reviewNewCards } from "@/lib/server/twin-review";
import { recentEventsSince } from "@/lib/server/teacher-stats";
import { getTeacher } from "@/lib/server/teachers";
import { extractCards } from "@/lib/server/twin-extract";
import { saveInterviewAnswer } from "@/lib/server/twin-interview";
import { gapKey, gapQueue, gapShown, gapText } from "@/lib/gaps";
import { CARD_LIMITS } from "@/lib/twin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "gaps");
  if (id instanceof Response) return id;
  try {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    // Newest first, so a busy tutor's recent questions are never cut off. A gap counts as answered while its cards
    // exist: if the tutor deletes them, the question comes back.
    const [events, refs] = await Promise.all([recentEventsSince(id, since, 5000), cardIdsByRef(id, "gap:")]);
    const answered = [...refs.keys()];
    return Response.json({ gaps: gapQueue(events, answered, 8) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[gaps]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "gaps", 12);
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { question?: unknown; answer?: unknown } | null;
  const question = typeof b?.question === "string" ? gapShown(b.question) : "";
  const answer = typeof b?.answer === "string" ? b.answer.trim() : "";
  if (gapText(question).split(" ").filter(Boolean).length < 2) return jsonError("bad_question", 400);
  if (answer.length < 3) return jsonError("empty_answer", 400);
  if (answer.length > 8000) return jsonError("too_long", 413);
  try {
    const t = await getTeacher(id);
    const key = gapKey(question);
    const { cards, usedModel } = await extractCards(
      answer,
      { question: `A student asked: "${question}". How would you answer?`, yields: ["method", "fact", "example", "mistake"], teacherName: t?.name ?? "the teacher", subjects: t?.subjects ?? [] },
      "interview",
    );
    if (!cards.length) return jsonError("nothing_learned", 422);
    // Nothing is lost on a failure: the new cards go in first, the old ones for this question are deleted after, and
    // the answer is kept last. The question shown (contact details taken out) is the only student text stored.
    const old = (await cardIdsByRef(id, key)).get(key) ?? [];
    if ((await listCards(id)).length - old.length + cards.length > CARD_LIMITS.perTeacher) return jsonError("too_many_cards", 409);
    const added = await addCards(id, cards.map((c) => ({ ...c, question, ...(usedModel ? {} : { checked: true }) })), key);
    if (!added.length) return jsonError("too_many_cards", 409);
    for (const cid of old) await deleteCard(id, cid);
    await saveInterviewAnswer(id, key, answer);
    if (usedModel) later("twin-review", () => reviewNewCards(id, added));
    return Response.json({ key, cards: added, usedModel });
  } catch (e) {
    console.error("[gaps]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
