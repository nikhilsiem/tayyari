// The weekly note a tutor forwards to their batch's parents (docs/PILOT.md, "parent report"). It is about the batch,
// never one child: students are anonymous to the tutor (a per-teacher hash), so there are no names and nothing that
// singles a student out. Built from the week's questions (teacher_events), the tutor's checks (pilot-signals) and
// homework. Plain text that reads well on WhatsApp (*bold* is WhatsApp's own bold).
import type { TeacherEvent } from "./server/teacher-stats";

export interface ParentReportInput {
  teacherName: string;
  /** Monday of the week (India date). */
  week: string;
  events: TeacherEvent[];
  /** Answers the tutor checked that week, and how many were right as given. */
  reviewed: number;
  approved: number;
  homework: { text: string; done: number }[];
}

export interface ParentReport {
  text: string;
  students: number;
  questions: number;
}

const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Pure. Topics many students asked about, and topics the notes could not answer well, for "worked on" / "needs work". */
export function parentReport(i: ParentReportInput): ParentReport {
  const students = new Set(i.events.map((e) => e.student));
  const byTopic = new Map<string, { students: Set<string>; weak: number; n: number }>();
  for (const e of i.events) {
    if (!e.topic) continue;
    const t = byTopic.get(e.topic) ?? { students: new Set<string>(), weak: 0, n: 0 };
    t.students.add(e.student);
    t.n++;
    if (e.confidence === "low" || e.confidence === "none") t.weak++;
    byTopic.set(e.topic, t);
  }
  const topics = [...byTopic.entries()].sort((a, b) => b[1].students.size - a[1].students.size || b[1].n - a[1].n);
  const worked = topics.slice(0, 5).map(([t]) => t);
  // "Needs more practice": asked by at least 2 students, or asked again and again.
  const hard = topics.filter(([, v]) => v.students.size >= 2 && (v.n >= 4 || v.weak >= 2)).slice(0, 3).map(([t]) => t);
  const end = new Date(Date.parse(`${i.week}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const voice = i.events.filter((e) => e.mode === "voice").length;

  const lines = [`*${i.teacherName}'s batch: week of ${fmtDay(i.week)} to ${fmtDay(end)}*`, ""];
  if (!i.events.length) lines.push("No questions to the AI assistant this week.");
  else {
    lines.push(`${students.size} student${students.size === 1 ? "" : "s"} asked ${i.events.length} question${i.events.length === 1 ? "" : "s"} between classes${voice ? ` (${voice} by voice)` : ""}.`);
    if (worked.length) lines.push("", "*Worked on*", ...worked.map((t) => `• ${t}`));
    if (hard.length) lines.push("", "*Needs more practice*", ...hard.map((t) => `• ${t}`), `${i.teacherName} will go over ${hard.length === 1 ? "this" : "these"} in class.`);
  }
  if (i.reviewed) lines.push("", `${i.teacherName} checked ${i.reviewed} of the AI's answers this week; ${i.approved} were right as given and the rest were corrected before students relied on them.`);
  const hw = i.homework.filter((h) => h.text);
  if (hw.length) lines.push("", "*Homework*", ...hw.slice(0, 3).map((h) => `• ${h.text}${students.size ? ` (${h.done} of ${students.size} marked done)` : ""}`));
  lines.push("", "Ask your child to show you their questions and answers in the app. No child's name or messages are shared in this note.");
  return { text: lines.join("\n"), students: students.size, questions: i.events.length };
}
