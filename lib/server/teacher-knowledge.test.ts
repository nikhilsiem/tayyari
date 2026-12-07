import { beforeEach, describe, expect, it } from "vitest";
import { addCards, deleteAllCards, deleteCard, listCards, resetKnowledgeForTests, twinContext, updateCard } from "./teacher-knowledge";
import { buildMessages, sourceTitles, twinBlock } from "../prompts";
import { cleanCard } from "../twin";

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

  it("is empty for a teacher with no cards", async () => {
    expect(await twinContext("nobody-xx11", "projectile")).toEqual({ snippets: [], style: "", rules: "" });
  });
});
