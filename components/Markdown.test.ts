import { describe, expect, it } from "vitest";
import { closeOpenMath, normalizeDisplayMath } from "./Markdown";

describe("normalizeDisplayMath", () => {
  it("expands a one-line display equation into fenced form", () => {
    expect(normalizeDisplayMath("So\n$$v = u + at$$\nthus")).toBe("So\n$$\nv = u + at\n$$\nthus");
  });
  it("leaves already-fenced and inline maths alone", () => {
    const s = "$$\nx^2\n$$ and $a$ plus text $$b$$ here";
    expect(normalizeDisplayMath(s)).toBe(s);
  });
});

describe("normalizeDisplayMath bracket delimiters", () => {
  it("converts \\[ \\] and \\( \\) to dollar delimiters", () => {
    const out = normalizeDisplayMath("so \\(a = F/m\\) and\n\\[\n\\vec F = m\\vec a\n\\]\nok");
    expect(out).toContain("$a = F/m$");
    expect(out).toContain("$$\n\\vec F = m\\vec a\n$$");
    expect(out).not.toContain("\\[");
    expect(out).not.toContain("\\(");
  });
});

describe("closeOpenMath", () => {
  it("closes an unterminated display block", () => {
    expect(closeOpenMath("a $$x")).toBe("a $$x\n$$");
  });
});
