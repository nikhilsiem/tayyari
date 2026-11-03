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

describe("closeOpenMath", () => {
  it("closes an unterminated display block", () => {
    expect(closeOpenMath("a $$x")).toBe("a $$x\n$$");
  });
});
