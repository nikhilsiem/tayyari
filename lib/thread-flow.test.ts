// Whole-result tests next to the property checks in verify/: the parts a JSON model cannot hold (error codes, Infinity
// and NaN, long ids) and a few literal results, so a field nobody modelled still has a test.
import { describe, expect, it } from "vitest";
import { settle, studentView, ThreadRuleError, type FlowThread } from "./thread-flow";
import { addUsage, summarizeUsage } from "./usage";

const held: FlowThread = { kind: "held", status: "new", answer: "θ = 45°", reply: "" };
const ask: FlowThread = { kind: "ask", status: "new", answer: "", reply: "" };
const code = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return e instanceof ThreadRuleError ? e.code : "other";
  }
  return "none";
};

describe("thread rules", () => {
  it("refuses with the code the inbox API returns", () => {
    expect(code(() => settle(held, "dismiss"))).toBe("held_cannot_be_dismissed");
    expect(code(() => settle(ask, "approve"))).toBe("nothing_to_approve");
    expect(code(() => settle(held, "correct", " x "))).toBe("empty_reply");
    expect(code(() => settle(held, "reply", ""))).toBe("empty_reply");
    expect(code(() => settle(held, "bogus" as never))).toBe("bad_action");
  });
  it("gives these whole results", () => {
    expect(settle(held, "approve", "ignored")).toEqual({ ...held, status: "approved", reply: "" });
    expect(settle(held, "correct", "  θ = 45° because sin 90° = 1  ")).toEqual({ ...held, status: "corrected", reply: "θ = 45° because sin 90° = 1" });
    expect(studentView(settle(held, "approve"))).toEqual({ reply: "θ = 45°", kind: "checked" });
    expect(studentView(settle({ ...held, kind: "answer" }, "correct", "no"))).toEqual({ reply: "no", kind: "correction" });
    expect(studentView(held)).toBeNull();
  });
});

describe("usage arithmetic", () => {
  it("ignores units that are not finite positive numbers", () => {
    expect(addUsage([], "d", "t", "s", { answers: Infinity, tts_chars: NaN, llm_in_chars: -Infinity, llm_out_chars: "5" as never })).toEqual([]);
  });
  it("cuts the student id at 64 characters, so long ids share a row", () => {
    const rows = addUsage(addUsage([], "d", "t", "s".repeat(70), { answers: 1 }), "d", "t", "s".repeat(64) + "x", { answers: 1 });
    expect(rows).toEqual([{ day: "d", teacherId: "t", student: "s".repeat(64), kind: "answers", units: 2 }]);
  });
  it("keeps every kind apart and prices each at its own rate", () => {
    const rows = addUsage([], "d", "t", "s", { answers: 1, llm_in_chars: 1, llm_out_chars: 2, tts_chars: 3, tts_cached_chars: 4, stt_seconds: 5 });
    expect(rows.map((r) => [r.kind, r.units])).toEqual([["answers", 1], ["llm_in_chars", 1], ["llm_out_chars", 2], ["tts_chars", 3], ["tts_cached_chars", 4], ["stt_seconds", 5]]);
    const [all] = summarizeUsage(rows, { answers: 1000, llm_in_chars: 100, llm_out_chars: 10, tts_chars: 1, tts_cached_chars: 0, stt_seconds: 0.01 });
    expect(all.cost).toBe(1000 + 100 + 20 + 3 + 0.05);
    expect(all.units).toEqual({ answers: 1, llm_in_chars: 1, llm_out_chars: 2, tts_chars: 3, tts_cached_chars: 4, stt_seconds: 5 });
  });
  it("gives this whole summary", () => {
    const rows = addUsage(addUsage([], "d", "t1", "a", { answers: 2, tts_chars: 300, tts_cached_chars: 100 }), "d", "t2", "b", { answers: 1, llm_in_chars: 1000 });
    const rates = { answers: 0, llm_in_chars: 0.001, llm_out_chars: 0, tts_chars: 0.003, tts_cached_chars: 0, stt_seconds: 0 };
    expect(summarizeUsage(rows, rates).map((r) => [r.teacherId, r.activeStudents, r.answers, r.cost, r.costPerActiveStudent, r.cacheHitRate])).toEqual([
      ["*", 2, 3, 1.9, 0.95, 0.25],
      ["t2", 1, 1, 1, 1, null],
      ["t1", 1, 2, 0.9, 0.9, 0.25],
    ]);
  });
});
