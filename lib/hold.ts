// "Training wheels" (docs/PILOT.md): when a teacher's answers wait for the teacher before the student sees them.
// Plain functions, shared by the chat route and tests.
import type { AnswerMode } from "./teachers";
import { NOTES_MARKER, SPEAK_MARKER, type LanguageCode } from "./types";

/** What the student sends with the "Show me the full answer" button (components/TextChat.tsx); the hints rule allows it. */
export const FULL_ANSWER_REQUEST = "Show me the full solution now.";

/** How a question sent as a photo is named in the tutor's inbox (the photo itself is not kept). */
export const PHOTO_QUESTION = "(a photo of a question)";

/** A greeting or "ok thanks" is not held: only something that looks like a real doubt. */
export const looksLikeDoubt = (text: string, hasImage: boolean) => hasImage || text.replace(/\s+/g, " ").trim().length >= 15;

/**
 * Hold this answer for the teacher? all: every doubt. unsure: anything not from the teacher's own checked notes.
 * A question with a photo is never held: the inbox does not keep the photo, so the tutor could only approve it blind.
 * It is answered at once and listed for the tutor to review (PHOTO_QUESTION), like any sent answer.
 */
export function shouldHold(mode: AnswerMode | undefined, grounding: "own" | "syllabus" | "check", text: string, hasImage: boolean): boolean {
  if (hasImage) return false;
  if (!mode || mode === "send" || !looksLikeDoubt(text, hasImage)) return false;
  return mode === "all" || grounding !== "own";
}

/** What the student gets at once instead of the answer. No time promise: the teacher answers when they can. */
export function heldReply(name: string, language: LanguageCode, voice: boolean): string {
  const hi = language === "hi-IN";
  const spoken = hi
    ? `मैंने यह सवाल ${name} को भेज दिया है। वो जवाब जाँच लें, फिर आपको होम स्क्रीन पर दिखेगा। तब तक कोई और सवाल पूछ सकते हो।`
    : `I've sent this to ${name} to check. You'll see the answer on your home screen once it's checked. Meanwhile, ask me anything else.`;
  if (voice) return `${spoken}\n${NOTES_MARKER}\n`;
  const display = hi
    ? `**आपका सवाल ${name} के पास है।** ${name} जवाब छात्रों को दिखाने से पहले खुद जाँचते हैं। जाँच होते ही जवाब आपकी होम स्क्रीन पर दिखेगा।\n\nतब तक कोई और सवाल पूछ सकते हो।`
    : `**Your question is with ${name}.** ${name} checks answers before students see them. As soon as it's checked, the answer will appear on your home screen.\n\nMeanwhile, you can ask me something else.`;
  return `${display}\n${SPEAK_MARKER}\n${spoken}`;
}
