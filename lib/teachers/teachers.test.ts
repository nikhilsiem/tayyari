import { describe, expect, it } from "vitest";
import { buildMessages } from "@/lib/prompts";
import { IngestError, chunkText, extractText } from "./ingest";
import { canTalkTo, vigyaTeacher } from "./registry";
import { noteTokens, queryTokens, slugify } from "./store";
import type { Teacher } from "./types";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const teacher: Teacher = { id: "T-ABCD2345", slug: "asha", name: "Asha Rao", tagline: "", subjects: ["Maths"], style: "I use cricket examples.", voice: "Avinash", gender: "male", hasPhoto: false, status: "draft", builtIn: false };

describe("chunkText", () => {
  it("keeps short text as one note, titled as given", () => {
    const c = chunkText("Limits", `${words(40)}\n\n${words(40)}`);
    expect(c).toHaveLength(1);
    expect(c[0]!.title).toBe("Limits");
  });
  it("splits long text at paragraph breaks into numbered parts", () => {
    const paras = Array.from({ length: 12 }, () => words(120)).join("\n\n");
    const c = chunkText("Calculus", paras);
    expect(c.length).toBeGreaterThan(1);
    expect(c[1]!.title).toBe("Calculus (part 2)");
    expect(Math.max(...c.map((x) => x.body.split(/\s+/).length))).toBeLessThanOrEqual(840);
  });
  it("refuses text that is too short", () => {
    expect(() => chunkText("x", "hello world")).toThrow(IngestError);
  });
});

describe("extractText", () => {
  it("reads plain text and explains audio and video are coming next", async () => {
    expect(await extractText("n.txt", new TextEncoder().encode("hello notes"))).toBe("hello notes");
    await expect(extractText("lecture.mp3", new Uint8Array(10))).rejects.toMatchObject({ code: "unsupported" });
    await expect(extractText("big.pdf", new Uint8Array(5 * 1024 * 1024))).rejects.toMatchObject({ code: "too_big" });
  });
});

describe("store helpers", () => {
  it("cuts words of any script, keeping Hindi vowel signs inside the word", () => {
    expect(queryTokens("What is the derivative of x^2?")).toEqual(["derivative"]);
    expect(queryTokens("न्यूटन का दूसरा नियम")).toEqual(["न्यूटन", "दूसरा", "नियम"]);
    expect(queryTokens("a !!")).toEqual([]);
    expect(noteTokens("Force equals mass times acceleration. Force!")).toEqual(["force", "equals", "mass", "times", "acceleration"]);
  });
  it("makes url slugs", () => {
    expect(slugify("Asha Rao (Maths)")).toBe("asha-rao-maths");
    expect(slugify("!!!")).toBe("teacher");
  });
});

describe("teacher access and prompt", () => {
  it("Vigya is always live; a draft teacher is visible only to that teacher", () => {
    expect(vigyaTeacher().builtIn).toBe(true);
    expect(canTalkTo(vigyaTeacher(), null)).toBe(true);
    expect(canTalkTo(teacher, null)).toBe(false);
    expect(canTalkTo(teacher, "T-OTHER")).toBe(false);
    expect(canTalkTo(teacher, teacher.id)).toBe(true);
    expect(canTalkTo({ ...teacher, status: "live" }, null)).toBe(true);
    expect(canTalkTo({ ...teacher, status: "suspended" }, null)).toBe(false);
  });
  it("another teacher's prompt names them, carries their style and cites their notes", () => {
    const req = { messages: [{ role: "user" as const, content: "limits?" }], language: "en-IN" as const };
    const sys = buildMessages(req, [{ id: "n1", kind: "note", title: "Limits", text: "A limit is..." }], { teacher })[0]!.content;
    expect(sys).toMatch(/You are Asha Rao/);
    expect(sys).toMatch(/cricket examples/);
    expect(sys).toMatch(/from Asha Rao's own notes/);
    const vigya = buildMessages(req, [], { teacher: vigyaTeacher() })[0]!.content;
    expect(vigya).not.toMatch(/YOUR IDENTITY/);
  });
});

import { genderOf, isVoice, VOICES } from "./voices";
import { ttsBody } from "@/lib/server/gnani";

describe("voices", () => {
  it("knows the 13 Timbre v3.0 voices and their gender", () => {
    expect(VOICES).toHaveLength(13);
    expect(genderOf("Avinash")).toBe("male");
    expect(genderOf("Vasudha")).toBe("female");
    expect(isVoice("Nalini")).toBe(false); // a v2.5 voice is not valid for v3.0
  });
  it("sends a teacher's own voice to Gnani, and Vigya's default otherwise", () => {
    expect(ttsBody("hi", "hi-IN", "Avinash").voice).toBe("Avinash");
    expect(ttsBody("hi", "hi-IN").voice).toBeTruthy();
  });
  it("a male teacher's prompt says masculine forms, a female teacher's feminine", () => {
    const req = { messages: [{ role: "user" as const, content: "hi" }], language: "hi-IN" as const };
    expect(buildMessages(req, [], { teacher })[0]!.content).toMatch(/You are a man/);
    expect(buildMessages(req, [], { teacher: { ...teacher, gender: "female" } })[0]!.content).toMatch(/You are a woman/);
  });
});
