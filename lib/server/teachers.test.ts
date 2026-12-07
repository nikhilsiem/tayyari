import { afterEach, describe, expect, it } from "vitest";
import { chunkNotes, createTeacher, deleteTeacher, getPortrait, getTeacher, listTeachers, requestTeacherId, resetTeacherStoreForTests, resolveTeacher, searchNotes, teacherNotesFor, updateTeacher } from "./teachers";
import { DEFAULT_FACE_BOXES, parseTeacherInput, teacherSlug, voiceById, type TeacherInput } from "../teachers";
import { buildMessages, buildSystemPrompt, buildVoiceSystemPrompt } from "../prompts";
import { gnaniVoice } from "./gnani";
import { ttsVoice } from "./sarvam";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const input = (over: Partial<Record<string, unknown>> = {}) => ({
  name: "Sharma Sir",
  gender: "male",
  tagline: "Physics for JEE, the Kota way",
  subjects: ["physics"],
  style: "Always start from a real-life example, then the formula.",
  voiceId: "rahulmehta",
  mouth: DEFAULT_FACE_BOXES.mouth,
  eyes: DEFAULT_FACE_BOXES.eyes,
  portrait: PNG,
  notes: "# Projectile motion\n\nRange R = u^2 sin 2θ / g. Sharma Sir trick: range is maximum at 45 degrees because sin 90 is 1.\n\n# Friction\n\nStatic friction adjusts itself up to mu N.",
  consent: true,
  declaration: { kind: "self" },
  ...over,
});

afterEach(() => resetTeacherStoreForTests());

describe("parseTeacherInput", () => {
  it("accepts a full create body and rejects missing consent, bad voice and bad photo", () => {
    expect(typeof parseTeacherInput(input())).toBe("object");
    expect(parseTeacherInput(input({ consent: false }))).toBe("consent_required");
    expect(parseTeacherInput(input({ voiceId: "nope" }))).toBe("invalid_voice");
    expect(parseTeacherInput(input({ portrait: "data:text/html;base64,AAAA" }))).toBe("invalid_portrait");
    expect(parseTeacherInput(input({ subjects: ["history"] }))).toBe("invalid_subjects");
    expect(parseTeacherInput({ style: "x" }, true)).toEqual({ style: "x" });
  });
  it("makes url-safe slugs", () => {
    expect(teacherSlug("Mrs. Iyer's Chemistry!", () => 0)).toBe("mrs-iyer-s-chemistry-aaaa");
    expect(teacherSlug("शर्मा", () => 0)).toBe("teacher-aaaa");
  });
});

describe("teacher store (memory)", () => {
  it("creates, lists by id, edits with the key only, and deletes", async () => {
    const { teacher, editKey } = await createTeacher(parseTeacherInput(input()) as TeacherInput);
    expect(teacher.builtin).toBe(false);
    expect(JSON.stringify(teacher)).not.toContain("Sharma Sir trick"); // notes are private
    expect((await getTeacher(teacher.id))?.name).toBe("Sharma Sir");
    expect((await getPortrait(teacher.id))?.type).toBe("image/png");
    expect((await listTeachers()).filter((t) => !t.house).map((t) => t.id)).toEqual(["vigya"]); // not listed until approved (house tutors are always listed)
    expect((await listTeachers([teacher.id])).map((t) => t.id)).toContain(teacher.id);
    expect(await updateTeacher(teacher.id, "wrong", { name: "X" })).toBeNull();
    expect((await updateTeacher(teacher.id, editKey, { tagline: "New" }))?.tagline).toBe("New");
    expect(await deleteTeacher(teacher.id, editKey)).toBe(true);
    expect(await getTeacher(teacher.id)).toBeNull();
    expect((await resolveTeacher(teacher.id)).id).toBe("vigya");
  });
  it("finds the teacher's own notes for a question", async () => {
    const { teacher } = await createTeacher(parseTeacherInput(input()) as TeacherInput);
    const hits = await teacherNotesFor(teacher.id, "when is the range of a projectile maximum?");
    expect(hits[0]?.title).toContain("Projectile motion");
    expect(await teacherNotesFor("vigya", "projectile range")).toEqual([]);
  });
});

describe("notes chunking and search", () => {
  it("splits on headings and finds the right chunk", () => {
    const notes = "# Optics\n\nLens formula 1/f = 1/v - 1/u.\n\n# Thermodynamics\n\nFirst law: dQ = dU + dW.";
    expect(chunkNotes(notes).map((c) => c.title)).toEqual(["Optics", "Thermodynamics"]);
    expect(searchNotes(notes, "first law of thermodynamics")[0]?.title).toContain("Thermodynamics");
    expect(searchNotes(notes, "photosynthesis")).toEqual([]);
  });
});

describe("requestTeacherId", () => {
  it("prefers an explicit id, then ?teacher=, then the cookie", () => {
    const r = new Request("http://x/api/tts/stream?teacher=abc-1234", { headers: { cookie: "a=1; tayyari_teacher=cookie-9999" } });
    expect(requestTeacherId(r, "body-1234")).toBe("body-1234");
    expect(requestTeacherId(r)).toBe("abc-1234");
    expect(requestTeacherId(new Request("http://x/", { headers: { cookie: "tayyari_teacher=cookie-9999" } }))).toBe("cookie-9999");
    expect(requestTeacherId(new Request("http://x/", { headers: { cookie: "tayyari_teacher=<script>" } }))).toBeNull();
  });
});

describe("prompts and voices for a created teacher", () => {
  const t = { name: "Sharma Sir", gender: "male" as const, subjects: ["physics"], style: "Real-life example first." };
  it("uses the teacher's name, masculine self-reference, subjects and style", () => {
    const p = buildSystemPrompt({ language: "hi-IN" }, { teacher: t });
    expect(p).toContain("You are Sharma Sir");
    expect(p).toContain("you are a man");
    expect(p).toContain('"मैं समझाता हूँ"');
    expect(p).toContain("in physics, from");
    const v = buildVoiceSystemPrompt({ language: "mr-IN" }, t);
    expect(v).toContain("मी सांगतो");
    const sys = buildMessages({ language: "en-IN", messages: [{ role: "user", content: "hi" }] }, [], { teacher: t })[0]!.content;
    expect(sys).toContain("TEACHING STYLE (written by Sharma Sir");
    expect(sys).toContain("Real-life example first.");
  });
  it("keeps Vigya's prompt unchanged by default", () => {
    const p = buildSystemPrompt({ language: "hi-IN" });
    expect(p).toContain("You are Vigya");
    expect(p).toContain("you are a woman");
    expect(p).not.toContain("TEACHING STYLE");
  });
  it("maps the voice id to Gnani and Sarvam voices", () => {
    expect(gnaniVoice("rahulmehta").voice).toBe("Rahulmehta");
    expect(gnaniVoice().voice).toBe("Vasudha");
    expect(ttsVoice("hi-IN", "vinod").speaker).toBe(voiceById("vinod").sarvam);
  });
});
