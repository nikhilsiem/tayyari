import { beforeEach, describe, expect, it } from "vitest";
import { addUsage, costReport, DEFAULT_RATES, meter, monthRange, resetMeterForTests, summarizeUsage } from "./cost-meter";
import { signalsCsv, weekOf, weeklySignals } from "./pilot-signals";
import type { TeacherEvent } from "./teacher-stats";
import type { Thread } from "./teacher-inbox";
import type { TeacherFlag } from "./teacher-flags";
import { parentReport } from "../parent-report";

beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.COST_RATES;
  resetMeterForTests();
});

describe("cost meter", () => {
  it("sums usage per teacher and prices it per active student", async () => {
    process.env.COST_RATES = JSON.stringify({ llm_in_chars: 0.001, llm_out_chars: 0.002, tts_chars: 0.01, stt_seconds: 0.1 });
    await meter("t1", "s1", { answers: 1, llm_in_chars: 1000, llm_out_chars: 500, tts_chars: 100, stt_seconds: 10 });
    await meter("t1", "s2", { answers: 1, llm_in_chars: 1000, llm_out_chars: 500, tts_cached_chars: 100 });
    await meter("t2", "s3", { tts_chars: 50 }); // speech but no answer: not an active student
    await meter("t1", "s1", { answers: 0, bogus: 5 } as never); // ignored
    const { from, to } = monthRange();
    const rows = await costReport(from, to);
    const all = rows.find((r) => r.teacherId === "*")!;
    const t1 = rows.find((r) => r.teacherId === "t1")!;
    // t1: llm 2000*0.001 + 1000*0.002 = 4; tts 100*0.01 = 1; stt 10*0.1 = 1 -> 6
    expect(t1.cost).toBe(6);
    expect(t1.activeStudents).toBe(2);
    expect(t1.costPerActiveStudent).toBe(3);
    expect(t1.cacheHitRate).toBe(0.5);
    expect(rows.find((r) => r.teacherId === "t2")!.costPerActiveStudent).toBeNull();
    expect(all.cost).toBe(6.5);
    expect(all.activeStudents).toBe(2);
  });

  it("ignores bad COST_RATES and never throws", async () => {
    process.env.COST_RATES = "not json";
    await expect(meter("t1", "s1", { answers: 1, tts_chars: 1000 })).resolves.toBeUndefined();
    const t1 = (await costReport("2000-01-01", "2999-01-01")).find((r) => r.teacherId === "t1")!;
    expect(t1.cost).toBe(3); // Rs 3 per 1,000 characters, the default rate
  });
});

const NOW = Date.parse("2026-12-09T06:00:00Z"); // a Wednesday
const ev = (student: string, at: string, topic = "Kinematics", confidence: TeacherEvent["confidence"] = "high"): TeacherEvent => ({
  teacherId: "t1", student, mode: "text", language: "en", question: "q", topic, confidence, ownNote: true, at,
});
const th = (p: Partial<Thread>): Thread => ({
  id: "x", kind: "answer", student: "s1", question: "q", answer: "a", topic: "", language: "en", status: "new", reply: "", at: "2026-12-08T04:00:00Z", replyAt: null, seen: false, cards: [], image: "", context: "", ...p,
});

describe("pilot signals", () => {
  it("weeks start on Monday, India time", () => {
    expect(weekOf("2026-12-09T06:00:00Z")).toBe("2026-12-07");
    expect(weekOf("2026-12-06T19:00:00Z")).toBe("2026-12-07"); // Monday 00:30 in India
    expect(weekOf("2026-12-06T18:00:00Z")).toBe("2026-11-30"); // Sunday 23:30 in India
  });

  it("counts students, accuracy of reviewed answers, held answers and turnaround per week", () => {
    const events = [ev("s1", "2026-12-08T04:00:00Z"), ev("s1", "2026-12-08T05:00:00Z"), ev("s2", "2026-12-08T05:00:00Z"), ev("s3", "2026-12-01T05:00:00Z")];
    const threads = [
      th({ status: "approved", replyAt: "2026-12-08T06:00:00Z" }),
      th({ status: "corrected", replyAt: "2026-12-08T06:00:00Z" }),
      th({ kind: "held", status: "approved", at: "2026-12-08T04:00:00Z", replyAt: "2026-12-08T06:00:00Z" }), // 2 h
      th({ kind: "held", status: "new", at: "2026-12-08T07:00:00Z" }),
      th({ kind: "ask", status: "replied", at: "2026-12-08T04:00:00Z", replyAt: "2026-12-08T08:00:00Z" }), // 4 h
      th({ status: "dismissed", replyAt: "2026-12-08T06:00:00Z" }), // not a review
    ];
    const flags: TeacherFlag[] = [{ id: "f", student: "s1", reason: "wrong", question: "", answer: "", language: "en", at: "2026-12-08T04:00:00Z", reviewed: false }];
    const [w, prev] = weeklySignals(events, threads, flags, 2, NOW);
    expect(w).toMatchObject({ week: "2026-12-07", activeStudents: 2, questions: 3, questionsPerStudent: 1.5, approved: 2, corrected: 1, reviewed: 3, reported: 1, held: 2, heldWaiting: 1, turnaroundHours: 3 });
    expect(w!.accuracy).toBeCloseTo(0.667, 3);
    expect(prev).toMatchObject({ week: "2026-11-30", activeStudents: 1, reviewed: 0, accuracy: null, turnaroundHours: null });
  });

  it("writes a CSV that a spreadsheet cannot run as a formula", () => {
    const [w] = weeklySignals([], [], [], 1, NOW);
    const csv = signalsCsv([{ teacher: { id: "t1", name: '=HYPERLINK("x"), Sir', plan: "trial" }, weeks: [w!] }]);
    const [head, row] = csv.trim().split("\n");
    expect(head!.split(",")[0]).toBe("teacher_id");
    expect(row).toContain(`"'=HYPERLINK(""x""), Sir"`);
    expect(row).toContain("2026-12-07");
  });
  it("guards every formula start, not only =", () => {
    const [w] = weeklySignals([], [], [], 1, NOW);
    for (const name of ["-1+1", "+A1", "@SUM(A1)", "\t=1", "\r=1"]) {
      const row = signalsCsv([{ teacher: { id: "t1", name, plan: "trial" }, weeks: [w!] }]).trim().split("\n")[1]!;
      expect(row.split(",")[1]!.replace(/^"/, "").startsWith("'")).toBe(true);
    }
  });
});

describe("parent report", () => {
  it("is about the batch, with practice topics and the tutor's checks, and no student ids", () => {
    const events = [
      ev("s1", "2026-12-08T04:00:00Z", "Projectile motion", "low"),
      ev("s2", "2026-12-08T04:00:00Z", "Projectile motion", "none"),
      ev("s2", "2026-12-08T05:00:00Z", "Vectors"),
      ev("s3", "2026-12-08T06:00:00Z", "Vectors"),
    ];
    const r = parentReport({ teacherName: "Sharma Sir", week: "2026-12-07", events, reviewed: 5, approved: 4, homework: [{ text: "HC Verma ch 4, Q1-10", done: 1 }] });
    expect(r.students).toBe(3);
    expect(r.text).toContain("3 students asked 4 questions");
    expect(r.text).toMatch(/Needs more practice\*\n• Projectile motion/);
    expect(r.text).toContain("checked 5 of the AI's answers");
    expect(r.text).toContain("(1 of 3 marked done)");
    expect(r.text).toContain("4 were right as given, and Sharma Sir corrected the rest.");
    expect(r.text).not.toMatch(/s1|s2|s3/);
  });

  it("can be written in Hindi, with the same facts", () => {
    const events = [ev("s1", "2026-12-08T04:00:00Z", "Vectors"), ev("s2", "2026-12-08T05:00:00Z", "Vectors"), ev("s3", "2026-12-08T05:30:00Z", "Vectors")];
    const r = parentReport({ teacherName: "Sharma Sir", week: "2026-12-07", events, reviewed: 3, approved: 2, homework: [{ text: "NCERT ch 4", done: 1 }], lang: "hi" });
    expect(r.text).toContain("3 विद्यार्थियों ने क्लास के बीच 3 सवाल पूछे");
    expect(r.text).toContain("AI के 3 जवाब जाँचे। 2 जवाब सही");
    expect(r.text).toContain("(3 में से 1 ने पूरा किया)");
    expect(r.text).toContain("• Vectors");
    expect(r.text).not.toMatch(/s1|s2/);
  });

  it("leaves out topics, counts and checks when fewer than 3 students used it, so the note cannot point at one child", () => {
    const events = [ev("s1", "2026-12-08T04:00:00Z", "Vectors"), ev("s2", "2026-12-08T05:00:00Z", "Projectile motion")];
    const r = parentReport({ teacherName: "Sharma Sir", week: "2026-12-07", events, reviewed: 1, approved: 1, homework: [{ text: "NCERT ch 4", done: 1 }] });
    expect(r.text).toContain("Fewer than 3 students");
    expect(r.text).not.toMatch(/Vectors|Projectile|asked 2|of 2 marked/);
    expect(r.text).not.toContain("checked"); // the tutor's checks of one or two children's answers stay out too
  });

  it("says so when nobody asked", () => {
    const r = parentReport({ teacherName: "Sharma Sir", week: "2026-12-07", events: [], reviewed: 0, approved: 0, homework: [] });
    expect(r.text).toContain("No questions to the AI assistant this week.");
    expect(r.text).not.toContain("checked");
  });
});

describe("voice cap", () => {
  it("is off by default and stops paid speech past the month's budget", async () => {
    const { overVoiceCap } = await import("./cost-meter");
    delete process.env.VOICE_CAP_CHARS;
    await meter("t1", "s1", { tts_chars: 10_000 });
    expect(await overVoiceCap("t1", "s1")).toBe(false);
    process.env.VOICE_CAP_CHARS = "4000";
    resetMeterForTests();
    await meter("t1", "s1", { tts_chars: 3000, tts_cached_chars: 5000 });
    expect(await overVoiceCap("t1", "s1")).toBe(false); // cached speech is free
    resetMeterForTests();
    await meter("t1", "s1", { tts_chars: 4200 });
    expect(await overVoiceCap("t1", "s1")).toBe(true);
    expect(await overVoiceCap("t1", "s2")).toBe(false);
    delete process.env.VOICE_CAP_CHARS;
  });
});

describe("the cost per active student in docs/VENDOR-QUOTES.md", () => {
  it("is Rs 21.05 at list prices for the stated month of one student, and Rs 16.85 with a 4,000-character speech budget", () => {
    // 60 questions (18 by voice): 7,400 prompt and 1,200 answer characters each, 300 spoken characters and 4 s of speech per voice turn.
    const month = (spoken: number) =>
      addUsage([], "2026-12-01", "t1", "s1", { answers: 60, llm_in_chars: 60 * 7400, llm_out_chars: 60 * 1200, tts_chars: spoken, stt_seconds: 18 * 4 });
    const [all] = summarizeUsage(month(18 * 300), DEFAULT_RATES);
    expect(all!.costPerActiveStudent).toBe(21.05);
    expect(summarizeUsage(month(4000), DEFAULT_RATES)[0]!.costPerActiveStudent).toBe(16.85);
  });
});
