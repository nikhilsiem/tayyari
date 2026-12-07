import { describe, expect, it } from "vitest";
import { buildMessages } from "../prompts";
import { TRACKS } from "../teachers";
import { HOUSE_TEACHERS } from "./house-teachers";
import { checkEditKey, getTeacher, listTeachers, teacherNotesFor } from "./teachers";

describe("house tutors (original personas)", () => {
  it("are fifteen, listed, labelled house, with notes and fixed face boxes", async () => {
    expect(HOUSE_TEACHERS).toHaveLength(15);
    expect(new Set(HOUSE_TEACHERS.map((h) => h.portrait)).size).toBe(15);
    for (const k of TRACKS) expect(HOUSE_TEACHERS.filter((h) => h.tracks?.includes(k)).length).toBeGreaterThanOrEqual(3);
    const list = await listTeachers();
    for (const h of HOUSE_TEACHERS) {
      const t = list.find((x) => x.id === h.id)!;
      expect(t).toMatchObject({ house: true, builtin: false, listed: true });
      expect(t).not.toHaveProperty("notes");
      expect(h.notes.length).toBeGreaterThan(2000);
      expect(h.notes).not.toMatch(/^---|"look"/); // front matter stripped
      expect(h.languages?.length).toBeGreaterThan(0);
      expect(h.mouth.cy).toBeGreaterThan(0.55); // measured on the photo, below the eyes
      expect(h.mouth.cy).toBeLessThan(0.7);
      expect(h.eyes!.left.cx).toBeLessThan(h.eyes!.right.cx);
      expect(h.portrait).toMatch(/^\/avatar\/house\/.+\.jpg$/);
    }
    expect((await getTeacher("nila-maths"))?.name).toBe("Nila");
  });
  it("answer from their own notes, with page titles to cite", async () => {
    const kabir = await teacherNotesFor("kabir-chemistry", "why is phenol more acidic than ethanol");
    expect(kabir[0]?.title).toMatch(/Acids, bases and acidic strength \(p\. 4\)/);
    const nila = await teacherNotesFor("nila-maths", "discriminant of quadratic equation");
    expect(nila[0]?.title).toMatch(/Quadratic equations/);
    const cases: [string, string, RegExp][] = [
      ["rohan-jeemaths", "King's property definite integral sin x over sin x plus cos x", /Definite integration \(p\. 5\)/],
      ["zoya-neetchemistry", "Cannizzaro reaction aldehyde without alpha hydrogen", /Organic reactions to know/],
      ["ananya-jeephysics", "acceleration of a disc rolling down an incline without slipping", /Rotational dynamics and rolling/],
      ["dev-maths10", "HCF and LCM by prime factorisation", /Real numbers \(p\. 1\)/],
      ["sravani-science10", "iron nail in copper sulphate solution turns green", /Chemical reactions|Common doubts/],
      ["kavya-neetphysics", "escape velocity and orbital velocity", /Work, energy, power and gravitation/],
    ];
    for (const [id, q, title] of cases) expect((await teacherNotesFor(id, q))[0]?.title, id).toMatch(title);
  });
  it("cannot be edited, and the prompt says they are a persona, not a real teacher", async () => {
    expect(await checkEditKey("tara-physics", "anything")).toBeNull();
    const t = HOUSE_TEACHERS[0]!;
    const p = buildMessages({ language: "hi-IN", messages: [{ role: "user", content: "hi" }] }, [], { teacher: { name: t.name, gender: t.gender, style: t.style, house: true } })[0]!.content as string;
    expect(p).toContain("original Brightor AI tutor persona");
    expect(p).not.toContain("the real teacher you represent");
    expect(p).toContain("similar problem for them to solve alone"); // the shared help ladder survives the cap
    const rohan = HOUSE_TEACHERS.find((h) => h.id === "rohan-jeemaths")!;
    const q = buildMessages({ language: "hi-IN", messages: [{ role: "user", content: "hi" }] }, [], { teacher: { name: rohan.name, gender: rohan.gender, style: rohan.style, house: true, tracks: rohan.tracks } })[0]!.content as string;
    expect(q).toContain("Prepares students for: JEE.");
    expect(q).toContain("say exactly when the shortcut fails");
  });
});
