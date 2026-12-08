// The go/kill signals of the tutor pilot (docs/PILOT.md), per tutor and per week (Monday to Sunday, India time):
//   active students and questions per student   from teacher_events
//   accuracy: approved / (approved + corrected)  from teacher_threads, answers the tutor reviewed that week
//   reported answers                             from teacher_flags
//   held answers and inbox turnaround            from teacher_threads (ask and held, time to the tutor's action)
//   cost per active student                      from usage_meter (lib/server/cost-meter.ts)
// Accuracy only counts answers the tutor looked at: a tutor who reviews only doubtful answers sees a lower rate than
// the true one; one who approves without reading, a higher one. Read it with "reviewed".
import { costReport } from "./cost-meter";
import { eventsSince, type TeacherEvent } from "./teacher-stats";
import { flagsSince, type TeacherFlag } from "./teacher-flags";
import { threadsSince, type Thread } from "./teacher-inbox";

export interface WeekSignals {
  /** Monday of the week, India date ("2026-12-14"). */
  week: string;
  activeStudents: number;
  questions: number;
  questionsPerStudent: number | null;
  /** Answers the tutor approved / corrected that week (answers to review and held answers). */
  approved: number;
  corrected: number;
  reviewed: number;
  /** approved / reviewed, or null with nothing reviewed. */
  accuracy: number | null;
  reported: number;
  /** Answers held for the tutor that week, and how many are still waiting. */
  held: number;
  heldWaiting: number;
  /** Median hours from a student's ask or held answer to the tutor's action. */
  turnaroundHours: number | null;
  /** Rupees at the meter's rates (lib/server/cost-meter.ts), when asked for. */
  cost?: number;
  costPerActiveStudent?: number | null;
}

const IST = 5.5 * 3600_000;
/** Monday (India date) of the week containing `iso`. */
export function weekOf(iso: string): string {
  const d = new Date(Date.parse(iso) + IST);
  const dow = (d.getUTCDay() + 6) % 7; // Monday 0
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow)).toISOString().slice(0, 10);
}
/** The UTC instant a week (India Monday 00:00) starts. */
const weekStartIso = (week: string) => new Date(Date.parse(`${week}T00:00:00Z`) - IST).toISOString();

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Pure: weekly signals from raw rows, newest week first. Unit-tested. */
export function weeklySignals(events: TeacherEvent[], threads: Thread[], flags: TeacherFlag[], weeks: number, now = Date.now()): WeekSignals[] {
  const out: WeekSignals[] = [];
  let w = weekOf(new Date(now).toISOString());
  for (let i = 0; i < weeks; i++) {
    const inWeek = (iso?: string | null) => !!iso && weekOf(iso) === w;
    const evs = events.filter((e) => inWeek(e.at));
    const students = new Set(evs.map((e) => e.student)).size;
    const reviewedThreads = threads.filter((t) => (t.kind === "answer" || t.kind === "held") && (t.status === "approved" || t.status === "corrected") && inWeek(t.replyAt));
    const approved = reviewedThreads.filter((t) => t.status === "approved").length;
    const corrected = reviewedThreads.length - approved;
    const held = threads.filter((t) => t.kind === "held" && inWeek(t.at));
    const handled = threads.filter((t) => (t.kind === "ask" || t.kind === "held") && t.status !== "new" && t.replyAt && inWeek(t.replyAt));
    out.push({
      week: w,
      activeStudents: students,
      questions: evs.length,
      questionsPerStudent: students ? Math.round((evs.length / students) * 10) / 10 : null,
      approved,
      corrected,
      reviewed: reviewedThreads.length,
      accuracy: reviewedThreads.length ? Math.round((approved / reviewedThreads.length) * 1000) / 1000 : null,
      reported: flags.filter((f) => inWeek(f.at)).length,
      held: held.length,
      heldWaiting: held.filter((t) => t.status === "new").length,
      turnaroundHours: (() => {
        const m = median(handled.map((t) => (Date.parse(t.replyAt!) - Date.parse(t.at)) / 3600_000));
        return m === null ? null : Math.round(m * 10) / 10;
      })(),
    });
    w = new Date(Date.parse(`${w}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  }
  return out;
}

/** A tutor's last `weeks` weeks, newest first; with cost when `withCost`. */
export async function tutorSignals(teacherId: string, weeks = 6, withCost = false, now = Date.now()): Promise<WeekSignals[]> {
  const first = weekOf(new Date(now - (weeks - 1) * 7 * 86_400_000).toISOString());
  const since = weekStartIso(first);
  const [events, threads, flags] = await Promise.all([eventsSince(teacherId, since), threadsSince(teacherId, since), flagsSince(teacherId, since)]);
  const rows = weeklySignals(events, threads, flags, weeks, now);
  if (!withCost) return rows;
  for (const r of rows) {
    const to = new Date(Date.parse(`${r.week}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
    const c = (await costReport(r.week, to)).find((x) => x.teacherId === teacherId);
    r.cost = c?.cost ?? 0;
    r.costPerActiveStudent = c?.costPerActiveStudent ?? null;
  }
  return rows;
}

const CSV_COLS = ["teacher_id", "teacher_name", "plan", "trial_ends", "price", "paid_until", "created", "first_question", "week", "active_students", "questions", "questions_per_student", "reviewed", "approved", "corrected", "accuracy", "reported", "held", "held_waiting", "turnaround_hours", "cost_rs", "cost_per_active_student_rs"] as const;

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything that needs it. A leading = + - @, tab or carriage return can run as a formula in a spreadsheet;
  // only a plain number (a negative one included) is left as it is.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** One CSV for the go/kill sheet: a row per tutor per week. */
export function signalsCsv(rows: { teacher: { id: string; name: string; createdAt?: string; plan?: string | null; trialEndsAt?: string | null; price?: number | null; paidUntil?: string | null; firstQuestionAt?: string | null }; weeks: WeekSignals[] }[]): string {
  const lines = [CSV_COLS.join(",")];
  for (const { teacher: t, weeks } of rows)
    for (const w of weeks)
      lines.push(
        [t.id, t.name, t.plan, t.trialEndsAt?.slice(0, 10), t.price, t.paidUntil?.slice(0, 10), t.createdAt?.slice(0, 10), t.firstQuestionAt?.slice(0, 16), w.week, w.activeStudents, w.questions, w.questionsPerStudent, w.reviewed, w.approved, w.corrected, w.accuracy, w.reported, w.held, w.heldWaiting, w.turnaroundHours, w.cost, w.costPerActiveStudent]
          .map(cell)
          .join(","),
      );
  return lines.join("\n") + "\n";
}
