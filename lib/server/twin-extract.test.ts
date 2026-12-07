import { describe, expect, it } from "vitest";
import { extractCards, fallbackCard, parseCards } from "./twin-extract";

const hint = { teacherName: "Sharma Sir", subjects: ["physics"] };

describe("twin extraction", () => {
  it("parses a JSON array inside prose or code fences", () => {
    const reply = 'Here you go:\n```json\n[{"kind":"method","topic":"Projectile motion","body":"Main pehle x aur y alag karta hoon."},{"kind":"style","topic":"Speech","body":"I call students beta."},{"kind":"bogus","body":"x"}]\n```';
    const cards = parseCards(reply, "interview");
    expect(cards).toHaveLength(2);
    expect(cards[0]).toMatchObject({ kind: "method", topic: "Projectile motion", source: "interview" });
    expect(cards[1]).toMatchObject({ kind: "style", topic: "" }); // style cards have no topic
  });

  it("returns nothing for a reply without an array", () => {
    expect(parseCards("sorry, I cannot", "notes")).toEqual([]);
    expect(parseCards("[not json", "notes")).toEqual([]);
  });

  it("keeps the words as one card when there is no model", async () => {
    const r = await extractCards("Never solve the whole assignment. Send fee questions to me.", { ...hint, yields: ["boundary"] }, "interview", { provider: null });
    expect(r.usedModel).toBe(false);
    expect(r.cards).toEqual([{ kind: "boundary", topic: "", question: "", body: "Never solve the whole assignment. Send fee questions to me.", source: "interview" }]);
  });

  it("takes the first line as the topic for notes", () => {
    expect(fallbackCard("Ohm's law\n\nV = IR for ohmic conductors.", hint, "notes")[0]).toMatchObject({ kind: "fact", topic: "Ohm's law" });
  });
});
