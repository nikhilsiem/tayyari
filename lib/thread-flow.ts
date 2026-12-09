// The rules of an inbox thread, as pure functions (the store in lib/server/teacher-inbox.ts and the inbox API use them).
//   settle(thread, action, text)  the tutor acts on a thread; throws ThreadRuleError when the action is not allowed
//   studentView(thread)           what the student sees of it, or null while there is nothing to show
// Properties (verify/thread-flow.check.mjs, docs/PILOT.md): a held answer reaches the student only after the tutor approved,
// corrected or replied to it, what they then see is never empty and never changes afterwards, and a held answer can
// never be dismissed.
// No clock here: the caller stamps replyAt.

export type ThreadKind = "ask" | "answer" | "held";
export type ThreadStatus = "new" | "approved" | "corrected" | "replied" | "dismissed";
export type TutorAction = "approve" | "correct" | "reply" | "dismiss";

export const ACTION_STATUS: Record<TutorAction, Exclude<ThreadStatus, "new">> = { approve: "approved", correct: "corrected", reply: "replied", dismiss: "dismissed" };
export const REPLY_MAX = 3000;
export const REPLY_MIN = 1; // "5" or "B" is a whole correction

export interface FlowThread {
  kind: ThreadKind;
  status: ThreadStatus;
  /** The AI's answer (empty for an ask). */
  answer: string;
  /** The tutor's words (empty unless corrected or replied). */
  reply: string;
}

export type ThreadRuleCode = "empty_reply" | "nothing_to_approve" | "held_cannot_be_dismissed" | "bad_action" | "already_settled";

export class ThreadRuleError extends Error {
  readonly code: ThreadRuleCode;
  constructor(code: ThreadRuleCode, message: string) {
    super(message);
    this.code = code;
  }
}

const isAction = (a: unknown): a is TutorAction => typeof a === "string" && a in ACTION_STATUS;

/** A sent answer the tutor approved may still get a correction (the student then sees the correction). */
export const canCorrectLater = (t: Pick<FlowThread, "kind" | "status">, action: TutorAction) => t.kind === "answer" && t.status === "approved" && action === "correct";

/** The tutor's one action on a new thread. Returns the new thread; never changes kind or answer. */
export function settle<T extends FlowThread>(t: T, action: TutorAction, text = ""): T {
  if (!isAction(action)) throw new ThreadRuleError("bad_action", "unknown action");
  // One action per thread, so what the student was shown never changes behind their back (a second tab, a double tap).
  // The one exception: an answer the student already had, which the tutor marked right, can still be corrected later.
  if (t.status !== "new" && !canCorrectLater(t, action)) throw new ThreadRuleError("already_settled", "the tutor already acted on this thread");
  const words = String(text).trim().slice(0, REPLY_MAX);
  if ((action === "correct" || action === "reply") && words.length < REPLY_MIN) throw new ThreadRuleError("empty_reply", "a correction or reply needs words");
  if (action === "approve" && !t.answer.trim()) throw new ThreadRuleError("nothing_to_approve", "there is no answer to approve");
  // A held student is told the answer is with the tutor: dropping it would leave them waiting for ever.
  if (action === "dismiss" && t.kind === "held") throw new ThreadRuleError("held_cannot_be_dismissed", "a held answer must be sent or corrected");
  return { ...t, status: ACTION_STATUS[action], reply: action === "correct" || action === "reply" ? words : "" };
}

export interface StudentView {
  reply: string;
  /** checked: the tutor approved a held answer; correction: a sent answer was corrected; reply: the tutor's own words. */
  kind: "checked" | "correction" | "reply";
}

/** What the student sees of a thread, or null. A held answer stays hidden until the tutor acts. */
export function studentView(t: FlowThread): StudentView | null {
  if (t.status === "approved") return t.kind === "held" && t.answer.trim() ? { reply: t.answer, kind: "checked" } : null;
  if ((t.status === "corrected" || t.status === "replied") && t.reply.trim()) return { reply: t.reply, kind: t.status === "corrected" && t.kind !== "held" ? "correction" : "reply" };
  return null;
}
