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
  /** The note's language: English (default) or Hindi. Topic names and homework stay as the tutor wrote them. */
  lang?: ParentLang;
}

export const PARENT_LANGS = ["en", "hi"] as const;
export type ParentLang = (typeof PARENT_LANGS)[number];

const COPY: Record<ParentLang, {
  title: (name: string, from: string, to: string) => string;
  none: string;
  few: string;
  asked: (students: number, questions: number, voice: number) => string;
  worked: string;
  practice: string;
  willCover: (name: string, n: number) => string;
  checked: (name: string, reviewed: number, approved: number) => string;
  homework: string;
  done: (done: number, of: number) => string;
  footer: string;
}> = {
  en: {
    title: (n, f, t) => `*${n}'s batch: week of ${f} to ${t}*`,
    none: "No questions to the AI assistant this week.",
    asked: (s, q, v) => `${s} student${s === 1 ? "" : "s"} asked ${q} question${q === 1 ? "" : "s"} between classes${v ? ` (${v} by voice)` : ""}.`,
    worked: "*Worked on*",
    practice: "*Needs more practice*",
    willCover: (n, k) => `${n} will go over ${k === 1 ? "this" : "these"} in class.`,
    checked: (n, r, a) => `${n} checked ${r} of the AI's answers this week. ${a} ${a === 1 ? "was" : "were"} right as given${a < r ? `, and ${n} corrected the rest` : ""}.`,
    few: "Fewer than 3 students used the app this week, so this note leaves out the batch's topics and counts: with so few, they would point at one child.",
    homework: "*Homework*",
    done: (d, o) => ` (${d} of ${o} marked done)`,
    footer: "Ask your child to show you their questions and answers in the app. No child's name or messages are shared in this note.",
  },
  hi: {
    title: (n, f, t) => `*${n} का बैच: ${f} से ${t} तक का हफ़्ता*`,
    none: "इस हफ़्ते AI सहायक से कोई सवाल नहीं पूछा गया।",
    asked: (s, q, v) => `${s} ${s === 1 ? "विद्यार्थी" : "विद्यार्थियों"} ने क्लास के बीच ${q} सवाल पूछे${v ? ` (${v} आवाज़ से)` : ""}।`,
    worked: "*इन विषयों पर काम हुआ*",
    practice: "*इनमें और अभ्यास चाहिए*",
    willCover: (n) => `${n} इन्हें क्लास में फिर से समझाएँगे।`,
    checked: (n, r, a) => `${n} ने इस हफ़्ते AI के ${r} जवाब जाँचे। ${a} जवाब सही थे${a < r ? `, और बाक़ी ${n} ने सुधारे` : ""}।`,
    few: "इस हफ़्ते 3 से कम विद्यार्थियों ने ऐप इस्तेमाल किया, इसलिए इस नोट में बैच के विषय और गिनती नहीं हैं: इतने कम में वे किसी एक बच्चे की ओर इशारा करते।",
    homework: "*होमवर्क*",
    done: (d, o) => ` (${o} में से ${d} ने पूरा किया)`,
    footer: "अपने बच्चे से ऐप में उनके सवाल और जवाब दिखाने को कहें। इस संदेश में किसी बच्चे का नाम या संदेश शामिल नहीं है।",
  },
};

export interface ParentReport {
  text: string;
  students: number;
  questions: number;
}

const fmtDay = (iso: string, lang: ParentLang = "en") => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** The fewest students a weekly note gives topics and counts for. */
export const MIN_STUDENTS = 3;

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

  const c = COPY[i.lang ?? "en"] ?? COPY.en;
  const lines = [c.title(i.teacherName, fmtDay(i.week, i.lang), fmtDay(end, i.lang)), ""];
  // Below this many students, topics and counts would point at one child (docs/PILOT.md): the note says so instead.
  const few = students.size > 0 && students.size < MIN_STUDENTS;
  if (!i.events.length) lines.push(c.none);
  else if (few) lines.push(c.few);
  else {
    lines.push(c.asked(students.size, i.events.length, voice));
    if (worked.length) lines.push("", c.worked, ...worked.map((t) => `• ${t}`));
    if (hard.length) lines.push("", c.practice, ...hard.map((t) => `• ${t}`), c.willCover(i.teacherName, hard.length));
  }
  // Below MIN_STUDENTS the tutor's checks are about one or two children too.
  if (i.reviewed && !few) lines.push("", c.checked(i.teacherName, i.reviewed, i.approved));
  const hw = i.homework.filter((h) => h.text);
  if (hw.length) lines.push("", c.homework, ...hw.slice(0, 3).map((h) => `• ${h.text}${students.size && !few ? c.done(h.done, students.size) : ""}`));
  lines.push("", c.footer);
  return { text: lines.join("\n"), students: students.size, questions: i.events.length };
}
