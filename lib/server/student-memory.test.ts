import { describe, expect, it } from "vitest";
import { deriveMemory, memoryBlock, EMPTY_MEMORY } from "./student-memory";
import type { TeacherEvent } from "./teacher-stats";

const ev = (topic: string, confidence: TeacherEvent["confidence"] = "high"): TeacherEvent => ({
  teacherId: "t",
  student: "s",
  mode: "voice",
  language: "hi-IN",
  question: "q",
  topic,
  confidence,
  ownNote: true,
});

describe("student memory", () => {
  it("lists covered topics newest first, without repeats", () => {
    const m = deriveMemory([ev("Friction"), ev("Projectile motion"), ev("Friction")], [], new Set());
    expect(m.covered).toEqual(["Friction", "Projectile motion"]);
    expect(m.questions).toBe(3);
  });

  it("marks a topic as hard after 3 questions, or 2 with weak answers", () => {
    const m = deriveMemory([ev("Friction"), ev("Friction"), ev("Friction"), ev("Rotation", "low"), ev("Rotation", "none"), ev("Optics")], [], new Set());
    expect(m.struggles).toEqual(["Friction", "Rotation"]);
  });

  it("keeps only homework the student has not marked done", () => {
    const hw = [
      { id: "1", text: "HC Verma ch 3, Q 1-10", createdAt: "" },
      { id: "2", text: "Revise friction", createdAt: "" },
    ];
    expect(deriveMemory([], hw, new Set(["1"])).homework.map((h) => h.id)).toEqual(["2"]);
  });

  it("adds nothing to the prompt for a new student", () => {
    expect(memoryBlock(EMPTY_MEMORY, "Sharma Sir")).toBe("");
    const b = memoryBlock(deriveMemory([ev("Friction")], [{ id: "2", text: "Revise friction", createdAt: "" }], new Set()), "Sharma Sir");
    expect(b).toContain("Covered recently: Friction");
    expect(b).toContain('Homework from Sharma Sir not marked done: "Revise friction"');
  });
});
