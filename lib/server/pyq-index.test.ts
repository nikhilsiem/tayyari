import { describe, expect, it } from "vitest";
import { buildIndex, questionSnippet } from "./kb-index";

const q = { id: "pyq-1", subject: "physics", topic: "Gravitation", exam: ["jee"], question: "Escape velocity from Earth is", options: ["11.2 km/s", "7.9 km/s"], answer: "A", solution: "WRONG community solution text", trust: "community" };

describe("imported (community) questions in retrieval", () => {
  it("never expose a community solution, and say the key is unverified", () => {
    const s = questionSnippet(q);
    expect(s.text).not.toContain("WRONG");
    expect(s.text).toContain("unverified");
    expect(questionSnippet({ ...q, trust: undefined }).text).toContain("WRONG community solution text");
  });
  it("do not index the solution text", () => {
    const ix = buildIndex([], [q]);
    expect(JSON.stringify([...ix.postings.keys()])).not.toContain("wrong");
  });
});
