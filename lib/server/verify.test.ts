import { describe, expect, it } from "vitest";
import {
  checkArithmetic,
  evalMath,
  extractAnswer,
  finalAnswerSpan,
  inferKind,
  latexToExpr,
  matchesGold,
  numbersMatch,
  safeEval,
  stripThinking,
  verify,
} from "./verify";

describe("safeEval", () => {
  it("evaluates arithmetic with the usual precedence", () => {
    expect(safeEval("2+3*4")).toBe(14);
    expect(safeEval("(2+3)*4")).toBe(20);
    expect(safeEval("-2^2")).toBe(-4);
    expect(safeEval("2^3^2")).toBe(512);
    expect(safeEval("2**10")).toBe(1024);
    expect(safeEval("10/4")).toBe(2.5);
    expect(safeEval("3e8/2")).toBe(1.5e8);
  });
  it("supports constants, functions and implicit multiplication", () => {
    expect(safeEval("2pi")).toBeCloseTo(2 * Math.PI);
    expect(safeEval("sqrt(16)+ln(e)")).toBeCloseTo(5);
    expect(safeEval("log(1000)")).toBeCloseTo(3);
    expect(safeEval("2(3+4)")).toBe(14);
    expect(safeEval("sin(pi/2)")).toBeCloseTo(1);
  });
  it("rejects anything that is not closed arithmetic", () => {
    for (const bad of ["x+1", "1/0", "process.exit()", "require('fs')", "constructor", "2+", "((2)", "1 2", "alert(1)", "", "0/0", "sqrt(-1)"]) {
      expect(safeEval(bad)).toBeNull();
    }
  });
  it("refuses very long or deeply nested input", () => {
    expect(safeEval("1+".repeat(200) + "1")).toBeNull();
    expect(safeEval("(".repeat(100) + "1" + ")".repeat(100))).toBeNull();
  });
});

describe("LaTeX to expression", () => {
  it("handles fractions, roots, powers and times", () => {
    expect(evalMath("\\frac{7}{3}")).toBeCloseTo(7 / 3);
    expect(evalMath("\\dfrac{1}{\\sqrt{2}}")).toBeCloseTo(Math.SQRT1_2);
    expect(evalMath("2\\sqrt{3}")).toBeCloseTo(2 * Math.sqrt(3));
    expect(evalMath("6.63 \\times 10^{-34}")).toBeCloseTo(6.63e-34, 40);
    expect(evalMath("$3 \\cdot 10^{8}$")).toBe(3e8);
    expect(evalMath("\\sqrt[3]{27}")).toBeCloseTo(3);
    expect(evalMath("2.5 x 10^3")).toBe(2500);
  });
  it("leaves unknown names unevaluable", () => {
    expect(evalMath("v = u + at")).toBeNull();
    expect(latexToExpr("\\frac{a}{b}")).toContain("a");
  });
});

describe("extractAnswer", () => {
  it("reads option letters in several shapes", () => {
    expect(extractAnswer("work...\nFINAL ANSWER: B", "option")).toMatchObject({ kind: "option", value: "B" });
    expect(extractAnswer("FINAL ANSWER: (A), (C)", "option")?.value).toBe("AC");
    expect(extractAnswer("**Final answer:** A, C and D", "option")?.value).toBe("ACD");
    expect(extractAnswer("FINAL ANSWER: DCA", "option")?.value).toBe("ACD");
    expect(extractAnswer("FINAL ANSWER: $\\boxed{BD}$", "option")?.value).toBe("BD");
    expect(extractAnswer("so option (B) it is.\nAnswer: option (B) is correct", "option")?.value).toBe("B");
  });
  it("reads numbers, scientific notation, units, fractions and boxed answers", () => {
    expect(extractAnswer("FINAL ANSWER: 4.47", "numeric")?.number).toBe(4.47);
    expect(extractAnswer("FINAL ANSWER: $x = 2.5 \\times 10^{-3}$ m", "numeric")?.number).toBeCloseTo(0.0025);
    expect(extractAnswer("Final Answer: 1,250.50 J", "numeric")?.number).toBe(1250.5);
    expect(extractAnswer("FINAL ANSWER: \\frac{3}{4}", "numeric")?.number).toBe(0.75);
    expect(extractAnswer("hence $\\boxed{6.3}$", "numeric")?.number).toBe(6.3);
    expect(extractAnswer("FINAL ANSWER: -12", "numeric")?.number).toBe(-12);
    expect(extractAnswer("FINAL ANSWER: 25 %", "numeric")?.number).toBe(25);
  });
  it("uses the LAST final-answer marker and ignores <think> blocks", () => {
    expect(extractAnswer("FINAL ANSWER: A\nwait, recheck\nFINAL ANSWER: C", "option")?.value).toBe("C");
    expect(extractAnswer("<think>FINAL ANSWER: A</think>FINAL ANSWER: D", "option")?.value).toBe("D");
    expect(stripThinking("a<think>zzz")).toBe("a");
  });
  it("returns null when there is no parsable answer", () => {
    expect(extractAnswer("I could not solve this.", "numeric")).toBeNull();
    expect(extractAnswer("FINAL ANSWER: nine", "numeric")).toBeNull();
    expect(extractAnswer("FINAL ANSWER: 9", "option")).toBeNull();
    expect(finalAnswerSpan("")).toBeNull();
  });
  it("a 'Final Answer' heading above the FINAL ANSWER line does not hide the line", () => {
    expect(extractAnswer("## Final Answer\n\nFINAL ANSWER: AB", "option")?.value).toBe("AB");
    expect(extractAnswer("**Final answer:** $B$\nQuick check?", "option")?.value).toBe("B");
  });
  it("infers the kind from the question", () => {
    expect(inferKind("Pick one.\n\n(A) 1\n\n(B) 2\n\n(C) 3")).toBe("option");
    expect(inferKind("Find the speed of the block in m/s.")).toBe("numeric");
  });
});

describe("matching and scoring", () => {
  it("compares numbers to about 2 decimals or 0.5 %", () => {
    expect(numbersMatch(4.466, 4.47)).toBe(true);
    expect(numbersMatch(1250, 1254)).toBe(true);
    expect(numbersMatch(1250, 1300)).toBe(false);
    expect(numbersMatch(6.63e-34, 6.4e-34)).toBe(false); // absolute slack must not apply to tiny values
    expect(numbersMatch(NaN, 1)).toBe(false);
  });
  it("scores MCQ, integer and numeric answers against gold", () => {
    expect(matchesGold({ kind: "option", value: "ACD" }, "DCA", "mcq_multiple")).toBe(true);
    expect(matchesGold({ kind: "option", value: "AC" }, "ACD", "mcq_multiple")).toBe(false);
    expect(matchesGold({ kind: "numeric", value: "6", number: 6 }, "6", "integer")).toBe(true);
    expect(matchesGold({ kind: "numeric", value: "6.4", number: 6.4 }, "6", "integer")).toBe(false);
    expect(matchesGold({ kind: "numeric", value: "6.28", number: 6.28 }, "6.3", "numeric")).toBe(true);
    expect(matchesGold(null, "A", "mcq_single")).toBe(false);
  });
});

describe("checkArithmetic", () => {
  it("counts wrong links in numeric equality chains and ignores what it cannot read", () => {
    const r = checkArithmetic("$v = 3 \\times 10^8 / 2 = 1.5 \\times 10^8$\n$2+2 = 5$\n$F = ma = 4 \\cdot 3 = 12$\nsome words = other words");
    expect(r.checked).toBe(3);
    expect(r.wrong).toBe(1);
  });
  it("tolerates rounding", () => {
    expect(checkArithmetic("$\\frac{1}{3} \\approx 0.333$")).toEqual({ checked: 1, wrong: 0 });
    expect(checkArithmetic("$22/7 = 3.14$")).toEqual({ checked: 1, wrong: 0 });
  });
});

describe("verify (self-consistency)", () => {
  const f = (a: string) => `work\nFINAL ANSWER: ${a}`;
  it("agrees and is confident when samples match", () => {
    const r = verify([f("4.47"), f("4.466"), f("4.47")], { kind: "numeric" });
    expect(r).toMatchObject({ answer: "4.47", agreed: true, support: 3, parsed: 3 });
    expect(r.confidence).toBeGreaterThanOrEqual(0.9);
  });
  it("two agreeing samples clear the escalation threshold, one alone does not", () => {
    expect(verify([f("B"), f("B")], { kind: "option" }).confidence).toBeGreaterThanOrEqual(0.7);
    expect(verify([f("B")], { kind: "option" })).toMatchObject({ answer: "B", agreed: false });
    expect(verify([f("B")], { kind: "option" }).confidence).toBeLessThan(0.7);
  });
  it("takes the majority but reports disagreement with lower confidence", () => {
    const r = verify([f("B"), f("C"), f("B")], { kind: "option" });
    expect(r.answer).toBe("B");
    expect(r.agreed).toBe(false);
    expect(r.confidence).toBeLessThan(0.7);
  });
  it("a split vote has low confidence and the earliest sample wins ties", () => {
    const r = verify([f("A"), f("D")], { kind: "option" });
    expect(r.answer).toBe("A");
    expect(r.confidence).toBeLessThan(0.3);
  });
  it("unparsable samples count against agreement", () => {
    const r = verify([f("12"), "no idea", f("12")], { kind: "numeric" });
    expect(r.answer).toBe("12");
    expect(r.parsed).toBe(2);
    expect(r.samples).toBe(3);
    expect(r.agreed).toBe(true);
  });
  it("returns a null answer with zero confidence when nothing parses", () => {
    expect(verify(["??", ""], { kind: "numeric" })).toMatchObject({ answer: null, agreed: false, confidence: 0 });
    expect(verify([], { kind: "option" }).answer).toBeNull();
  });
  it("lowers confidence when the winning working has a wrong arithmetic link", () => {
    const bad = "$2+2 = 5$\nFINAL ANSWER: 5";
    const good = "$2+3 = 5$\nFINAL ANSWER: 5";
    const a = verify([bad, good], { kind: "numeric" });
    const b = verify([good, bad], { kind: "numeric" });
    expect(a.arithmeticErrors).toBe(1);
    expect(a.confidence).toBeLessThan(b.confidence);
  });
});
