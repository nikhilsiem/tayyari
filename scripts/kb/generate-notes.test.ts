import { describe, expect, it } from "vitest";
import { costInr, DEFAULT_PRICE, parseJsonLoose, parseTopicLines, topicId, validateNote } from "./generate-notes.mjs";

const body = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const good = {
  title: "Cauchy-Schwarz inequality",
  aliases: ["Cauchy Schwarz", "कॉशी-श्वार्ज़ असमिका"],
  keyFormulas: ["$|\\langle u,v\\rangle|\\le\\|u\\|\\|v\\|$"],
  body: `${body(130)} Common misconception: x. Example: y.`,
};

describe("generate-notes pure logic", () => {
  it("parses topic lines and ignores comments", () => {
    const t = parseTopicLines("# c\n\nphysics | UG | Coriolis force | hint\nchemistry | school | Mole\n");
    expect(t).toHaveLength(2);
    expect(t[0]).toEqual({ subject: "physics", level: "UG", title: "Coriolis force", hint: "hint" });
    expect(t[1]!.hint).toBe("");
    expect(() => parseTopicLines("physics | PhD | x")).toThrow(/bad level/);
    expect(() => parseTopicLines("physics | UG")).toThrow(/bad topic line/);
  });
  it("makes stable ids, so a run can resume", () => {
    expect(topicId({ subject: "physics", level: "UG", title: "Coriolis force!", hint: "" })).toBe("g-phy-coriolis-force");
  });
  it("parses JSON out of fences and prose", () => {
    expect(parseJsonLoose('Sure:\n```json\n{"a":1,"b":{"c":2}}\n```')).toEqual({ a: 1, b: { c: 2 } });
    expect(parseJsonLoose("<think>{}</think>no json here")).toBeNull();
  });
  it("validates note structure", () => {
    expect(validateNote(good)).toEqual([]);
    expect(validateNote({ ...good, body: "short. Example: a. misconception" })[0]).toMatch(/words=/);
    expect(validateNote({ ...good, body: `${body(120)} Common misconception: x.` })).toContain("no worked example");
    expect(validateNote({ ...good, aliases: [] })).toContain("aliases");
    expect(validateNote(null)).toEqual(["not an object"]);
  });
  it("converts tokens to rupees", () => {
    const inr = costInr({ prompt: 1_000_000, completion: 1_000_000 }, DEFAULT_PRICE);
    expect(inr).toBeCloseTo((0.15 + 0.75) * 88, 5);
    expect(costInr({ prompt: 0, completion: 0 })).toBe(0);
  });
});
