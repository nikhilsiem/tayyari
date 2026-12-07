import { beforeEach, describe, expect, it } from "vitest";
import { addThread, inbox, markSeen, resetInboxForTests, studentReplies } from "./teacher-inbox";
import { listCards, resetKnowledgeForTests, twinContext } from "./teacher-knowledge";
import { createTeacher, resetTeacherStoreForTests } from "./teachers";
import { DEFAULT_FACE_BOXES } from "../teachers";
import { GET as inboxGET, POST as inboxPOST } from "../../app/api/teachers/[id]/inbox/route";
import { POST as askPOST } from "../../app/api/teachers/[id]/ask/route";
import { GET as repliesGET, POST as repliesPOST } from "../../app/api/teachers/[id]/replies/route";
import { studentHash } from "./teacher-stats";

const PORTRAIT = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AP//Z";

async function teacher() {
  return createTeacher({ name: "Sharma Sir", gender: "male", tagline: "Physics", subjects: ["physics"], style: "", voiceId: "vinod", mouth: DEFAULT_FACE_BOXES.mouth, eyes: DEFAULT_FACE_BOXES.eyes, portrait: PORTRAIT, consent: true });
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (url: string, init: RequestInit & { headers?: Record<string, string> } = {}) =>
  new Request(`http://localhost${url}`, { ...init, headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.9", ...(init.headers ?? {}) } });

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetInboxForTests();
  resetKnowledgeForTests();
  resetTeacherStoreForTests();
});

describe("teacher inbox store", () => {
  it("merges the same question asked twice within a minute, and an ask wins over an answer", async () => {
    await addThread("t1", { kind: "answer", student: "s1", question: "What is torque?", answer: "first" });
    await addThread("t1", { kind: "ask", student: "s1", question: "What is torque?", answer: "second" });
    const b = await inbox("t1");
    expect(b.asks).toHaveLength(1);
    expect(b.answers).toHaveLength(0);
    expect(b.asks[0]!.answer).toBe("second");
  });
});

describe("handoff and review flow", () => {
  it("student asks, teacher replies, student sees it once, the AI learns it", async () => {
    const { teacher: t, editKey } = await teacher();
    const student = { "x-vigya-student": "device-123" };
    const ask = await askPOST(req(`/api/teachers/${t.id}/ask`, { method: "POST", headers: student, body: JSON.stringify({ question: "Is centrifugal force real?", answer: "It is a pseudo force." }) }), ctx(t.id));
    expect(ask.status).toBe(200);

    expect((await inboxGET(req(`/api/teachers/${t.id}/inbox`), ctx(t.id))).status).toBe(404); // owner only
    const box = await (await inboxGET(req(`/api/teachers/${t.id}/inbox`, { headers: { "x-edit-key": editKey } }), ctx(t.id))).json();
    expect(box.asks).toHaveLength(1);
    expect(box.asks[0].student).toBe(studentHash(t.id, "device-123"));

    const r = await inboxPOST(
      req(`/api/teachers/${t.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: JSON.stringify({ id: box.asks[0].id, action: "reply", text: "Only in a rotating frame: from the ground it is just inertia, beta." }) }),
      ctx(t.id),
    );
    expect(r.status).toBe(200);

    const mine = await (await repliesGET(req(`/api/teachers/${t.id}/replies?unseen=1`, { headers: student }), ctx(t.id))).json();
    expect(mine.replies).toEqual([expect.objectContaining({ question: "Is centrifugal force real?", kind: "reply", reply: expect.stringMatching(/rotating frame/) })]);
    // Another device does not see it.
    expect((await (await repliesGET(req(`/api/teachers/${t.id}/replies?unseen=1`, { headers: { "x-vigya-student": "other" } }), ctx(t.id))).json()).replies).toEqual([]);
    await repliesPOST(req(`/api/teachers/${t.id}/replies`, { method: "POST", headers: student, body: JSON.stringify({ id: mine.replies[0].id }) }), ctx(t.id));
    expect((await (await repliesGET(req(`/api/teachers/${t.id}/replies?unseen=1`, { headers: student }), ctx(t.id))).json()).replies).toEqual([]);

    const cards = await listCards(t.id);
    expect(cards).toEqual([expect.objectContaining({ kind: "qa", source: "reply", question: "Is centrifugal force real?" })]);
    const found = await twinContext(t.id, "centrifugal force real rotating", 1);
    expect(found.snippets[0]!.title).toMatch(/my answer to a student/);
  });

  it("a correction reaches the student and replaces an earlier card for the same answer", async () => {
    const { teacher: t, editKey } = await teacher();
    const th = await addThread(t.id, { kind: "answer", student: studentHash(t.id, "dev-9"), question: "SI unit of power?", answer: "Joule" });
    const post = (action: string, text = "") =>
      inboxPOST(req(`/api/teachers/${t.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: JSON.stringify({ id: th!.id, action, text }) }), ctx(t.id));
    expect((await post("approve")).status).toBe(200);
    expect((await listCards(t.id))[0]).toMatchObject({ source: "approved", body: "Joule" });
    expect((await post("correct", "Watt. Joule is the unit of energy.")).status).toBe(200);
    const cards = await listCards(t.id);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ source: "correction", body: "Watt. Joule is the unit of energy." });
    expect(await studentReplies(t.id, studentHash(t.id, "dev-9"))).toEqual([expect.objectContaining({ kind: "correction" })]);
    expect((await post("correct", "")).status).toBe(400);
  });

  it("refuses an ask for the built-in teacher", async () => {
    expect((await askPOST(req(`/api/teachers/vigya/ask`, { method: "POST", body: JSON.stringify({ question: "hello there" }) }), ctx("vigya"))).status).toBe(404);
  });

  it("marks seen only for the right student", async () => {
    const th = await addThread("t2", { kind: "ask", student: "a", question: "q one" });
    const { settleThread } = await import("./teacher-inbox");
    await settleThread("t2", th!.id, "replied", "ok");
    await markSeen("t2", "b", th!.id);
    expect(await studentReplies("t2", "a", true)).toHaveLength(1);
  });
});

describe("correcting with a scope, and cards that led to wrong answers", () => {
  it("'only this student' goes into that student's memory, not the AI's knowledge; the used cards count a miss", async () => {
    const { teacher: t, editKey } = await teacher();
    const { addCards } = await import("./teacher-knowledge");
    const [card] = await addCards(t.id, [{ kind: "fact", topic: "Power", body: "Power is energy per unit time.", source: "manual" }]);
    const student = studentHash(t.id, "dev-5");
    const th = await addThread(t.id, { kind: "answer", student, question: "Unit of power?", answer: "Joule", cards: [card!.id] });
    const r = await inboxPOST(
      req(`/api/teachers/${t.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: JSON.stringify({ id: th!.id, action: "correct", text: "Watt, beta. Revise chapter 6 once more.", scope: "student" }) }),
      ctx(t.id),
    );
    expect(r.status).toBe(200);
    const cards = await listCards(t.id);
    expect(cards).toHaveLength(1); // no new card for everyone
    expect(cards[0]).toMatchObject({ id: card!.id, misses: 1 });
    expect(await studentReplies(t.id, student)).toEqual([expect.objectContaining({ kind: "correction" })]); // the student still gets it
    const { studentMemory, memoryBlock } = await import("./student-memory");
    const m = await studentMemory(t.id, student);
    expect(m.teacherNotes?.[0]).toMatch(/Revise chapter 6/);
    expect(memoryBlock(m, "Sharma Sir")).toMatch(/for this student only/);
    expect((await studentMemory(t.id, studentHash(t.id, "someone-else"))).teacherNotes).toBeUndefined();
  });

  it("a student's report counts against the cards behind that answer", async () => {
    const { teacher: t } = await teacher();
    const { addCards } = await import("./teacher-knowledge");
    const { POST: feedback } = await import("../../app/api/feedback/route");
    const [card] = await addCards(t.id, [{ kind: "fact", topic: "Power", body: "Power is energy per unit time.", source: "manual" }]);
    await addThread(t.id, { kind: "answer", student: studentHash(t.id, "dev-7"), question: "Unit of power?", answer: "Joule", cards: [card!.id] });
    const r = await feedback(req("/api/feedback", { method: "POST", headers: { "x-vigya-student": "dev-7" }, body: JSON.stringify({ rating: -1, reason: "wrong", question: "Unit of power?", answer: "Joule", teacherId: t.id }) }));
    expect(r.status).toBe(200);
    expect((await listCards(t.id))[0]).toMatchObject({ misses: 1 });
  });
});
