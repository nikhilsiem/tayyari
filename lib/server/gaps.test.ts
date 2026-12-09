// Teach the gaps: the route (owner only, limits) and the loop: a question the AI answered without the tutor's notes
// shows up, the tutor answers it, it leaves the list and the answer is a card the next student's search finds.
import { beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "../../app/api/teachers/route";
import { GET, POST } from "../../app/api/teachers/[id]/gaps/route";
import { buildCardIndex, deleteCard, resetKnowledgeForTests, listCards, searchCards } from "./teacher-knowledge";
import { resetTeacherStoreForTests } from "./teachers";
import { resetRateLimits } from "./http";
import { recordTeacherEvent, resetTeacherStatsForTests } from "./teacher-stats";
import { resetInterviewForTests } from "./twin-interview";
import { gapKey, gapQueue } from "../gaps";

const body = { name: "Sharma Sir", gender: "male", tagline: "Physics", subjects: ["physics"], style: "", voiceId: "vinod", consent: true, declaration: { kind: "self" } };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) =>
  new Request(`http://localhost${url}`, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.4.0.1", ...(init.headers ?? {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
const ev = (teacherId: string, question: string, ownNote = false, student = "s1") =>
  recordTeacherEvent({ teacherId, student, mode: "text", language: "en-IN", question, topic: "", confidence: ownNote ? "high" : "none", ownNote });

beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.REASONING_API_KEY;
  resetRateLimits();
  resetTeacherStoreForTests();
  resetKnowledgeForTests();
  resetTeacherStatsForTests();
  resetInterviewForTests();
});

describe("teach the gaps", () => {
  it("lists questions answered without the tutor's notes, most asked first, and drops one once taught", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const id = teacher.id as string;
    const H = { "x-edit-key": editKey };
    await ev(id, "What is a Carnot engine?");
    await ev(id, "what is a carnot ENGINE", false, "s2");
    await ev(id, "Explain entropy simply");
    await ev(id, "Why is range maximum at 45 degrees?", true); // answered from his notes: not a gap

    const g1 = await (await GET(req(`/api/teachers/${id}/gaps`, { headers: H }), ctx(id))).json();
    expect(g1.gaps.map((g: { question: string; count: number }) => [g.question.toLowerCase().replace("?", ""), g.count])).toEqual([
      ["what is a carnot engine", 2],
      ["explain entropy simply", 1],
    ]);

    const answer = "Carnot engine: the ideal engine between two temperatures. Efficiency = 1 - Tc/Th, in kelvin. Like a perfect pressure cooker.";
    const r = await POST(req(`/api/teachers/${id}/gaps`, { method: "POST", headers: H, body: { question: g1.gaps[0].question, answer } }), ctx(id));
    expect(r.status).toBe(200);
    const taught = await r.json();
    expect(taught.key).toBe(gapKey("What is a Carnot engine?"));
    expect(taught.cards.length).toBeGreaterThan(0);
    expect(taught.cards[0]).toMatchObject({ question: g1.gaps[0].question, checked: true });

    const g2 = await (await GET(req(`/api/teachers/${id}/gaps`, { headers: H }), ctx(id))).json();
    expect(g2.gaps.map((g: { question: string }) => g.question)).toEqual(["Explain entropy simply"]);
    // The next student who asks finds the tutor's own words.
    const hits = searchCards(buildCardIndex(await listCards(id)), "What is the efficiency of a Carnot engine?");
    expect(hits[0]?.text).toContain("Tc/Th");

    // A second answer replaces the first one's cards.
    await POST(req(`/api/teachers/${id}/gaps`, { method: "POST", headers: H, body: { question: "What is a Carnot engine?", answer: "Efficiency 1 - Tc/Th. Never 100%." } }), ctx(id));
    const cards = (await listCards(id)).filter((c) => c.body.includes("Tc/Th"));
    expect(cards.map((c) => c.body)).toEqual(["Efficiency 1 - Tc/Th. Never 100%."]);
  });

  it("never shows a student's contact details, counts students not messages, and brings a gap back if its notes are deleted", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const id = teacher.id as string;
    const H = { "x-edit-key": editKey };
    await ev(id, "I am Rohan, call me on 98765 43210: what is work?", false, "s1");
    await ev(id, "I am Rohan, call me on 98765 43210: what is work?", false, "s1");
    await ev(id, "thanks");
    const g = (await (await GET(req(`/api/teachers/${id}/gaps`, { headers: H }), ctx(id))).json()).gaps;
    expect(g).toHaveLength(1);
    expect(g[0].count).toBe(1);
    expect(g[0].question).not.toMatch(/Rohan|98765/);
    const r = await (await POST(req(`/api/teachers/${id}/gaps`, { method: "POST", headers: H, body: { question: g[0].question, answer: "Work is force times displacement along the force." } }), ctx(id))).json();
    expect(JSON.stringify(await listCards(id))).not.toMatch(/Rohan|98765/);
    expect((await (await GET(req(`/api/teachers/${id}/gaps`, { headers: H }), ctx(id))).json()).gaps).toHaveLength(0);
    for (const c of r.cards) await deleteCard(id, c.id);
    expect((await (await GET(req(`/api/teachers/${id}/gaps`, { headers: H }), ctx(id))).json()).gaps).toHaveLength(1);
  });

  it("is for the owner only, and refuses empty or oversized input", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const id = teacher.id as string;
    expect((await GET(req(`/api/teachers/${id}/gaps`), ctx(id))).status).toBe(404);
    expect((await GET(req(`/api/teachers/${id}/gaps`, { headers: { "x-edit-key": "wrong" } }), ctx(id))).status).toBe(404);
    const post = (b: unknown) => POST(req(`/api/teachers/${id}/gaps`, { method: "POST", headers: { "x-edit-key": editKey }, body: b }), ctx(id));
    expect((await post({ question: "ab", answer: "something" })).status).toBe(400);
    expect((await post({ question: "What is work?", answer: "  " })).status).toBe(400);
    expect((await post({ question: "What is work?", answer: "x".repeat(8001) })).status).toBe(413);
  });

  it("gapQueue: whole result for a small case", () => {
    expect(
      gapQueue(
        [
          { question: "What is work?", confidence: "none", ownNote: false, at: "2026-12-01", student: "a" },
          { question: "what is WORK", confidence: "low", ownNote: false, at: "2026-12-03", student: "b" },
          { question: "What is heat?", confidence: "high", ownNote: false, at: "2026-12-04" },
          { question: "What is power?", confidence: "high", ownNote: true, at: "2026-12-05" },
        ],
        [gapKey("What is heat")],
      ),
    ).toEqual([{ key: gapKey("what is work"), question: "what is WORK", count: 2, at: "2026-12-03" }]);
  });
});
