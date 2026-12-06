import { describe, expect, it } from "vitest";
import { buildMessages } from "../prompts";
import { HOUSE_TEACHERS } from "./house-teachers";
import { checkEditKey, getTeacher, listTeachers, teacherNotesFor } from "./teachers";

describe("house tutors (original personas)", () => {
  it("are five, listed, labelled house, with notes and fixed face boxes", async () => {
    expect(HOUSE_TEACHERS).toHaveLength(5);
    const list = await listTeachers();
    for (const h of HOUSE_TEACHERS) {
      const t = list.find((x) => x.id === h.id)!;
      expect(t).toMatchObject({ house: true, builtin: false, listed: true });
      expect(t).not.toHaveProperty("notes");
      expect(h.notes.length).toBeGreaterThan(2000);
      expect(h.portrait).toMatch(/^\/avatar\/house\/.+\.jpg$/);
    }
    expect((await getTeacher("nila-maths"))?.name).toBe("Nila");
  });
  it("answer from their own notes, with page titles to cite", async () => {
    const kabir = await teacherNotesFor("kabir-chemistry", "why is phenol more acidic than ethanol");
    expect(kabir[0]?.title).toMatch(/Acids, bases and acidic strength \(p\. 4\)/);
    const nila = await teacherNotesFor("nila-maths", "discriminant of quadratic equation");
    expect(nila[0]?.title).toMatch(/Quadratic equations/);
  });
  it("cannot be edited, and the prompt says they are a persona, not a real teacher", async () => {
    expect(await checkEditKey("tara-physics", "anything")).toBeNull();
    const t = HOUSE_TEACHERS[0]!;
    const p = buildMessages({ language: "hi-IN", messages: [{ role: "user", content: "hi" }] }, [], { teacher: { name: t.name, gender: t.gender, style: t.style, house: true } })[0]!.content as string;
    expect(p).toContain("original Tayyari AI tutor persona");
    expect(p).not.toContain("the real teacher you represent");
    expect(p).toContain("similar problem for them to solve alone"); // the shared help ladder survives the cap
  });
});
