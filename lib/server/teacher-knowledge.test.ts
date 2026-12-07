import { beforeEach, describe, expect, it } from "vitest";
import { addCards, bumpMisses, confirmCards, deleteAllCards, deleteCard, listCards, resetKnowledgeForTests, setFlag, twinContext, updateCard } from "./teacher-knowledge";
import { buildMessages, sourceTitles, twinBlock } from "../prompts";
import { cleanCard, examSession, reviewList } from "../twin";

const T = "sharma-sir-ab12";

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetKnowledgeForTests();
});

describe("knowledge cards", () => {
  it("adds, lists newest first, edits and deletes", async () => {
    const [a] = await addCards(T, [{ kind: "method", topic: "Projectile motion", body: "Split the motion into horizontal and vertical parts first." }]);
    await addCards(T, [{ kind: "fact", topic: "Ohm's law", body: "V equals I times R, for a resistor at constant temperature." }]);
    expect((await listCards(T)).map((c) => c.topic)).toEqual(["Ohm's law", "Projectile motion"]);
    const up = await updateCard(T, a!.id, { body: "Always split the motion into x and y parts first." });
    expect(up?.body).toMatch(/x and y/);
    expect(await deleteCard(T, a!.id)).toBe(true);
    expect(await listCards(T)).toHaveLength(1);
    await deleteAllCards(T);
    expect(await listCards(T)).toHaveLength(0);
  });

  it("rejects bad cards", () => {
    expect(cleanCard({ kind: "nonsense", body: "hello there" })).toBeNull();
    expect(cleanCard({ kind: "fact", body: "" })).toBeNull();
    expect(cleanCard({ kind: "fact", topic: "x".repeat(200), body: "ok body" })?.topic).toHaveLength(80);
  });

  it("finds the matching card, then follows its topic to the common mistake", async () => {
    await addCards(T, [
      { kind: "method", topic: "Projectile motion", body: "I split the velocity into horizontal and vertical components; horizontal stays constant, vertical has g.", source: "interview" },
      { kind: "mistake", topic: "Projectile motion", body: "Students put g in the horizontal equation. I tell them: horizontal mein koi force nahi.", source: "interview" },
      { kind: "fact", topic: "Ohm's law", body: "V equals I R.", source: "interview" },
    ]);
    await confirmCards(T, (await listCards(T)).map((c) => c.id));
    const ctx = await twinContext(T, "how to find range of projectile with velocity components", 1);
    expect(ctx.snippets[0]!.title).toMatch(/Projectile motion \(how i explain it\)/);
    expect(ctx.snippets[1]!.title).toMatch(/Projectile motion \(common mistake\)/);
    expect(ctx.snippets.every((s) => s.title.startsWith("Teacher's own note: "))).toBe(true);
    expect(sourceTitles(ctx.snippets).own[0]).toMatch(/Projectile motion/);
  });

  it("ranks the teacher's correction above other cards", async () => {
    await addCards(T, [{ kind: "fact", topic: "Escape velocity", body: "Escape velocity of earth is about 11.2 km per second, independent of mass.", source: "notes" }]);
    await addCards(T, [{ kind: "qa", topic: "Escape velocity", question: "Does escape velocity depend on mass?", body: "No, escape velocity does not depend on the mass of the body: 11.2 km/s for every object.", source: "correction" }]);
    const ctx = await twinContext(T, "escape velocity mass depend", 1);
    expect(ctx.snippets[0]!.title).toMatch(/my answer to a student/);
    expect(ctx.snippets[0]!.text).toMatch(/^Student asked:/);
  });

  it("ignores a single common word", async () => {
    await addCards(T, [{ kind: "opinion", topic: "Exam strategy", body: "Attempt chemistry first in the exam." }]);
    expect((await twinContext(T, "what is photosynthesis", 2)).snippets).toHaveLength(0);
  });

  it("puts style and rule cards in every prompt", async () => {
    await addCards(T, [
      { kind: "style", topic: "", body: "I speak Hinglish and call students 'beta'." },
      { kind: "boundary", topic: "", body: "Never solve the weekly assignment fully; send fee questions to me." },
    ]);
    const ctx = await twinContext(T, "anything at all", 2);
    expect(ctx.style).toMatch(/beta/);
    expect(ctx.rules).toMatch(/fee questions/);
    expect(ctx.snippets).toHaveLength(0); // style and rule cards are never searched
    const block = twinBlock({ style: ctx.style, rules: ctx.rules }, { name: "Sharma Sir", gender: "male", subjects: ["physics"], style: "" });
    expect(block).toMatch(/HOW SHARMA SIR TALKS/);
    expect(block).toMatch(/SHARMA SIR'S RULES/);
    const msgs = buildMessages({ messages: [{ role: "user", content: "hi" }], language: "en-IN", mode: "text" } as never, [], {
      teacher: { name: "Sharma Sir", gender: "male", subjects: ["physics"], style: "" },
      twin: { style: ctx.style, rules: ctx.rules },
    });
    expect(msgs[0]!.content).toMatch(/Ask Sharma Sir/);
  });

  it("an unchecked AI summary is used but not quoted as the teacher's; confirming makes it theirs", async () => {
    const [c] = await addCards(T, [{ kind: "method", topic: "Projectile motion", body: "Split the velocity into horizontal and vertical components; horizontal stays constant.", source: "notes" }]);
    expect(c!.checked).toBe(false);
    let ctx = await twinContext(T, "projectile horizontal vertical components", 1);
    expect(ctx.snippets[0]!.title).toMatch(/^Summary of the teacher's notes, not yet checked/);
    expect(sourceTitles(ctx.snippets).own).toEqual([]);
    expect(reviewList(await listCards(T)).map((r) => r.reason)).toEqual(["unchecked"]);
    await confirmCards(T, [c!.id]);
    ctx = await twinContext(T, "projectile horizontal vertical components", 1);
    expect(ctx.snippets[0]!.title).toMatch(/^Teacher's own note: Projectile motion/);
    expect(reviewList(await listCards(T))).toEqual([]);
  });

  it("an edit by the teacher confirms the card and clears its flag", async () => {
    const [c] = await addCards(T, [{ kind: "fact", topic: "Power", body: "The SI unit of power is joule.", source: "notes" }]);
    await setFlag(T, c!.id, { kind: "wrong", note: "The SI unit of power is the watt." });
    expect(reviewList(await listCards(T))[0]).toMatchObject({ reason: "wrong" });
    // A card flagged as wrong is not used until the teacher decides.
    expect((await twinContext(T, "SI unit of power joule", 2)).snippets).toEqual([]);
    const up = await updateCard(T, c!.id, { body: "The SI unit of power is the watt (joule per second)." });
    expect(up).toMatchObject({ checked: true, flag: null });
    expect((await twinContext(T, "SI unit of power watt", 2)).snippets).toHaveLength(1);
  });

  it("shows a conflict with the other card, and drops it once the other card is deleted", async () => {
    const [a] = await addCards(T, [{ kind: "fact", topic: "Escape velocity", body: "Escape velocity on earth is 11.2 km/s.", source: "manual" }]);
    const [b] = await addCards(T, [{ kind: "fact", topic: "Escape velocity", body: "Escape velocity on earth is 7.9 km/s.", source: "notes" }]);
    await setFlag(T, b!.id, { kind: "conflict", note: "Different values.", withId: a!.id });
    const r = reviewList(await listCards(T));
    expect(r[0]).toMatchObject({ reason: "conflict", card: { id: b!.id }, other: { id: a!.id } });
    await deleteCard(T, a!.id);
    expect(reviewList(await listCards(T)).map((x) => x.reason)).toEqual(["unchecked"]);
  });

  it("dates year-bound cards and asks again next session", async () => {
    const [c] = await addCards(T, [{ kind: "fact", topic: "JEE Main", body: "The exam pattern has 75 questions with negative marking of one mark.", source: "manual" }]);
    const [d] = await addCards(T, [{ kind: "fact", topic: "Newton's laws", body: "F equals m a.", source: "manual" }]);
    expect(c!.validFor).toBe(examSession());
    expect(d!.validFor).toBe(0);
    const next = examSession() + 1;
    expect(reviewList(await listCards(T), next).map((r) => [r.card.id, r.reason])).toEqual([[c!.id, "stale"]]);
    expect(examSession(new Date(2026, 11, 7))).toBe(2027);
    expect(examSession(new Date(2027, 2, 31))).toBe(2027);
    expect(examSession(new Date(2027, 3, 1))).toBe(2028);
  });

  it("cards behind corrected answers rank lower and go up the review list", async () => {
    const [a, b] = await addCards(T, [
      { kind: "method", topic: "Torque", body: "Torque is force times perpendicular distance from the axis of rotation.", source: "manual" },
      { kind: "method", topic: "Torque", body: "Torque equals force times the perpendicular distance to the rotation axis, r cross F.", source: "manual" },
    ]);
    await bumpMisses(T, [b!.id]);
    await bumpMisses(T, [b!.id]);
    const r = reviewList(await listCards(T));
    expect(r).toEqual([expect.objectContaining({ reason: "weak", card: expect.objectContaining({ id: b!.id, misses: 2 }) })]);
    const ctx = await twinContext(T, "torque force perpendicular distance axis rotation", 1);
    expect(ctx.snippets[0]!.id).toBe(`teacher-card-${a!.id}`);
  });

  it("is empty for a teacher with no cards", async () => {
    expect(await twinContext("nobody-xx11", "projectile")).toEqual({ snippets: [], style: "", rules: "" });
  });
});
