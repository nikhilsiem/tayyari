// Teach the gaps (lib/gaps.ts gapQueue). Owner only.
//   GET -> { gaps: GapItem[] }: students' questions of the last 30 days answered without the tutor's own notes,
//          most asked first, minus the ones the tutor already answered.
//   POST { question, answer } -> { key, cards, usedModel }: the tutor's answer becomes cards (ref = the gap's key);
//          a second answer to the same question replaces the first one's cards.
// Answers are kept with the interview answers (teacher_interview, qid = the gap's key), so they are deleted with the
// teacher (deleteInterview). Nothing here is about a student: the question text is the dashboard's (240 characters).
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { later } from "@/lib/server/later";
import { addCards, deleteCardsByRef } from "@/lib/server/teacher-knowledge";
import { reviewNewCards } from "@/lib/server/twin-review";
import { eventsSince } from "@/lib/server/teacher-stats";
import { getTeacher } from "@/lib/server/teachers";
import { extractCards } from "@/lib/server/twin-extract";
import { interviewAnswers, saveInterviewAnswer } from "@/lib/server/twin-interview";
import { GAP_MAX, gapKey, gapQueue, gapText } from "@/lib/gaps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "gaps");
  if (id instanceof Response) return id;
  try {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const [events, answers] = await Promise.all([eventsSince(id, since, 5000), interviewAnswers(id)]);
    const answered = Object.keys(answers).filter((k) => k.startsWith("gap:"));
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
  const question = typeof b?.question === "string" ? b.question.trim().slice(0, GAP_MAX) : "";
  const answer = typeof b?.answer === "string" ? b.answer.trim() : "";
  if (gapText(question).length < 3) return jsonError("bad_question", 400);
  if (answer.length < 3) return jsonError("empty_answer", 400);
  if (answer.length > 8000) return jsonError("too_long", 413);
  try {
    const t = await getTeacher(id);
    const key = gapKey(question);
    await saveInterviewAnswer(id, key, answer);
    const { cards, usedModel } = await extractCards(
      answer,
      { question: `A student asked: "${question}". How would you answer?`, yields: ["method", "fact", "example", "mistake"], teacherName: t?.name ?? "the teacher", subjects: t?.subjects ?? [] },
      "interview",
    );
    await deleteCardsByRef(id, key);
    // Each card carries the student's question, so search finds it the next time; without a model the card is the
    // tutor's own words as said, so it starts checked.
    const added = await addCards(id, cards.map((c) => ({ ...c, question, ...(usedModel ? {} : { checked: true }) })), key);
    if (usedModel) later("twin-review", () => reviewNewCards(id, added));
    return Response.json({ key, cards: added, usedModel });
  } catch (e) {
    console.error("[gaps]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}
