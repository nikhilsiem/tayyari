import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addCards, listCards, resetKnowledgeForTests } from "./teacher-knowledge";
import { parseVerdicts, reviewNewCards } from "./twin-review";
import type { Provider } from "./llm";
import { reviewList } from "../twin";

const T = "verma-maam-cd34";
const provider = { id: "test", url: "http://llm.test/v1/chat/completions", headers: {}, model: "test-model" } as unknown as Provider;

/** A stand-in model: answers with `reply`, and records what it was asked. */
function fakeModel(reply: (prompt: string) => string) {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body) as { messages: { content: string }[] };
    const prompt = body.messages.at(-1)!.content;
    asked.push(prompt);
    return new Response(JSON.stringify({ choices: [{ message: { content: reply(prompt) } }] }), { status: 200 });
  });
  return asked;
}

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetKnowledgeForTests();
});
afterEach(() => vi.unstubAllGlobals());

describe("background check of new cards", () => {
  it("parses verdicts and ignores junk", () => {
    expect(parseVerdicts('ok: [{"n":1,"wrong":"Unit is watt.","conflict":null,"why":null},{"n":"x"}]')).toEqual([{ n: 1, wrong: "Unit is watt.", conflict: null, why: null }]);
    expect(parseVerdicts("no idea")).toEqual([]);
  });

  it("flags a textbook error and a contradiction with an older card, without changing either card", async () => {
    const [old] = await addCards(T, [{ kind: "fact", topic: "Escape velocity", body: "Escape velocity on earth is 11.2 km/s.", source: "manual" }]);
    const fresh = await addCards(T, [
      { kind: "fact", topic: "Power", body: "The SI unit of power is joule.", source: "notes" },
      { kind: "fact", topic: "Escape velocity", body: "Escape velocity on earth is 7.9 km/s.", source: "notes" },
      { kind: "opinion", topic: "Revision", body: "Revise every Sunday.", source: "notes" },
    ]);
    const asked = fakeModel(() => JSON.stringify([
      { n: 1, wrong: "The SI unit of power is the watt.", conflict: null, why: null },
      { n: 2, wrong: null, conflict: old!.id, why: "11.2 km/s vs 7.9 km/s." },
      { n: 3, wrong: "Opinions are never fact-checked.", conflict: null, why: null },
    ]));
    expect(await reviewNewCards(T, fresh, { provider })).toBe(2);
    expect(asked[0]).toContain(`EXISTING id ${old!.id}`); // the older card on the same topic was shown
    expect(asked[0]).toContain("NEW 3 (fact check: no)");
    const cards = await listCards(T);
    const byBody = (b: string) => cards.find((c) => c.body.includes(b))!;
    expect(byBody("joule").flag).toEqual({ kind: "wrong", note: "The SI unit of power is the watt." });
    expect(byBody("joule").body).toBe("The SI unit of power is joule."); // never changed for the teacher
    expect(byBody("7.9").flag).toMatchObject({ kind: "conflict", withId: old!.id });
    expect(byBody("Sunday").flag).toBeNull();
    expect(reviewList(cards).slice(0, 2).map((r) => r.reason)).toEqual(["wrong", "conflict"]);
  });

  it("ignores a conflict with a card it was not shown, and does nothing without a model", async () => {
    const fresh = await addCards(T, [{ kind: "fact", topic: "Ohm's law", body: "V = IR.", source: "notes" }]);
    fakeModel(() => '[{"n":1,"wrong":null,"conflict":"999","why":"made up"}]');
    expect(await reviewNewCards(T, fresh, { provider })).toBe(0);
    expect(await reviewNewCards(T, fresh, { provider: null })).toBe(0);
  });

  it("survives a model error", async () => {
    const fresh = await addCards(T, [{ kind: "fact", topic: "Ohm's law", body: "V = IR.", source: "notes" }]);
    vi.stubGlobal("fetch", async () => new Response("busy", { status: 500 }));
    expect(await reviewNewCards(T, fresh, { provider })).toBe(0);
  });
});
