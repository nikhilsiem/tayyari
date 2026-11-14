import { describe, expect, it } from "vitest";
import { samplePractice, type PracticeQuestion } from "./content";

const mk = (id: string, exam: "jee" | "neet", subject: PracticeQuestion["subject"], community: boolean): PracticeQuestion => ({
  id, exam: [exam], subject, unitId: "u", topic: "t", difficulty: 2, type: "mcq", question: "q", options: ["a", "b"], answer: "A", solution: "s", ...(community ? { trust: "community" as const } : {}),
});

describe("samplePractice", () => {
  it("keeps every hand-written question and caps imported ones per exam x subject", () => {
    const all = [
      mk("own1", "jee", "physics", false),
      ...Array.from({ length: 100 }, (_, i) => mk(`j${i}`, "jee", "physics", true)),
      ...Array.from({ length: 7 }, (_, i) => mk(`n${i}`, "neet", "biology", true)),
    ];
    const s = samplePractice(all, 40);
    expect(s.filter((q) => q.id === "own1")).toHaveLength(1);
    expect(s.filter((q) => q.id.startsWith("j"))).toHaveLength(40);
    expect(s.filter((q) => q.id.startsWith("n"))).toHaveLength(7);
    expect(new Set(s.map((q) => q.id)).size).toBe(s.length);
  });
});
