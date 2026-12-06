import { afterEach, describe, expect, it } from "vitest";
import { aggregate, questionsByTeacher, studentRow, recordTeacherEvent, resetTeacherStatsForTests, studentHash, teacherStats, topicFromTitle, type TeacherEvent } from "./teacher-stats";

afterEach(() => resetTeacherStatsForTests());

const ev = (o: Partial<TeacherEvent>): TeacherEvent => ({
  teacherId: "sharma-sir-abcd",
  student: "s1",
  mode: "voice",
  language: "hi-IN",
  question: "projectile range kab maximum hoti hai",
  topic: "Projectile motion",
  confidence: "high",
  ownNote: false,
  at: new Date().toISOString(),
  ...o,
});

describe("topicFromTitle", () => {
  it("drops the subject prefix, the level and the teacher-note label", () => {
    expect(topicFromTitle("physics: Projectile motion (Class 11)")).toBe("Projectile motion");
    expect(topicFromTitle("Teacher's own note: Friction")).toBe("Friction");
    expect(topicFromTitle("chemistry: Mole concept (JEE/NEET)")).toBe("Mole concept");
    expect(topicFromTitle(undefined)).toBe("");
    expect(topicFromTitle("biology: ATP synthesis [UG]")).toBe("ATP synthesis");
    expect(topicFromTitle("biology: NEET-UG 2017 (NEET)")).toBe("");
    expect(topicFromTitle("Teacher's own note: Kinematics (notes, p. 1)")).toBe("Kinematics");
  });
});

describe("aggregate", () => {
  it("counts students, questions, topics, languages, gaps and per-day buckets", () => {
    const now = Date.now();
    const s = aggregate(
      [
        ev({}),
        ev({ student: "s2", mode: "text", language: "ta-IN", ownNote: true }),
        ev({ student: "s2", topic: "Friction", confidence: "none", question: "what is rolling friction?" }),
        ev({ at: new Date(now - 10 * 86_400_000).toISOString() }), // outside 7 days
      ],
      7,
      now,
    );
    expect(s.students).toBe(2);
    expect(s.questions).toBe(3);
    expect(s.perDay).toHaveLength(7);
    expect(s.perDay.reduce((a, d) => a + d.questions, 0)).toBe(3);
    expect(s.topics[0]).toEqual({ topic: "Projectile motion", questions: 2 });
    expect(s.languages.map((l) => l.language)).toEqual(["hi-IN", "ta-IN"]);
    expect(s.gaps.map((g) => g.question)).toEqual(["what is rolling friction?"]);
    expect(s.ownNoteShare).toBeCloseTo(1 / 3);
    expect(s.voiceShare).toBeCloseTo(2 / 3);
  });
});

describe("memory store", () => {
  it("records, de-duplicates a repeated voice turn, and reports per teacher", async () => {
    await recordTeacherEvent(ev({ at: undefined }));
    await recordTeacherEvent(ev({ at: undefined })); // speculative + confirmed request for the same turn
    await recordTeacherEvent(ev({ at: undefined, teacherId: "other-1234" }));
    expect((await teacherStats("sharma-sir-abcd")).questions).toBe(1);
    expect(await questionsByTeacher()).toEqual({ "sharma-sir-abcd": 1, "other-1234": 1 });
  });
  it("hashes students per teacher", () => {
    expect(studentHash("a-1234", "dev")).not.toBe(studentHash("b-1234", "dev"));
    expect(studentHash("a-1234", "dev")).toHaveLength(16);
  });
});

describe("studentRow", () => {
  const t0 = Date.parse("2026-12-10T13:00:00Z");
  const at = (min: number) => new Date(t0 + min * 60_000).toISOString();
  it("splits sessions at a 30-minute gap, newest first, and finds weak topics", () => {
    const r = studentRow("ab-c1xyz", [
      ev({ at: at(0), topic: "Friction", confidence: "none" }),
      ev({ at: at(5), topic: "Friction", confidence: "low", mode: "text" }),
      ev({ at: at(12), topic: "Projectile motion" }),
      ev({ at: at(120), topic: "Projectile motion" }),
      ev({ at: at(125), topic: "Projectile motion" }),
    ]);
    expect(r.label).toBe("ABC1");
    expect(r.questions).toBe(5);
    expect(r.lastAt).toBe(at(125));
    expect(r.sessions.map((s) => s.questions)).toEqual([2, 3]);
    expect(r.sessions[1]).toMatchObject({ minutes: 12, voice: 2, unanswered: 2, topics: ["Friction", "Projectile motion"] });
    expect(r.weak).toEqual(["Projectile motion", "Friction"]);
  });
  it("aggregate lists students most recent first", () => {
    const now = Date.now();
    const s = aggregate(
      [ev({ student: "old", at: new Date(now - 3_600_000).toISOString() }), ev({ student: "new", at: new Date(now - 60_000).toISOString() })],
      7,
      now,
    );
    expect(s.perStudent.map((x) => x.label)).toEqual(["NEW", "OLD"]);
  });
});
