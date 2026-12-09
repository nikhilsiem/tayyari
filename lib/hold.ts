// "Training wheels" (docs/PILOT.md): when a teacher's answers wait for the teacher before the student sees them.
// Plain functions, shared by the chat route and tests.
import type { AnswerMode } from "./teachers";
import { NOTES_MARKER, SPEAK_MARKER, type LanguageCode } from "./types";

/** What the student sends with the "Show me the full answer" button (components/TextChat.tsx); the hints rule allows it. */
export const FULL_ANSWER_REQUEST = "Show me the full solution now.";

/** How a question sent as a photo is named in the tutor's inbox when it came with no words. */
export const PHOTO_QUESTION = "(a photo of a question)";

/** Greetings, thanks and one-word acknowledgements, in English, Hinglish and Hindi. Everything else is a doubt. */
const SMALL_TALK =
  /^(?:(?:hi+|hello|hey|ok(?:ay)?|k|thanks?|thank\s*you|thx|ty|bye|good\s*(?:morning|night|evening|afternoon)|namaste|namaskar|yes|no|hmm+|haan|ha|nahi|theek\s*hai|thik\s*hai|accha|achha|got\s*it|शुक्रिया|धन्यवाद|नमस्ते|ठीक\s*है|हाँ|हां|नहीं|अच्छा|sir|madam|ma'?am|ji|didi|bhaiya)[\s.!?,🙏👍😊]*)+$/iu;

/** A greeting or "ok thanks" is not held; any real doubt is, however short ("बल क्या है?") and any photo. */
export const looksLikeDoubt = (text: string, hasImage: boolean) => {
  if (hasImage) return true;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length >= 2 && !SMALL_TALK.test(t);
};

/**
 * Hold this answer for the teacher? all: every doubt, photos included. unsure: anything not from the teacher's own
 * checked notes. A held photo question keeps its photo in the inbox (lib/server/teacher-inbox.ts), so the tutor sees
 * what the student sent before approving.
 */
export function shouldHold(mode: AnswerMode | undefined, grounding: "own" | "syllabus" | "check", text: string, hasImage: boolean): boolean {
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

/**
 * What the student's last message is about. "Show me the full solution now" (the hints-first button) is about the
 * question before it: that one is looked up in the notes and named in the tutor's inbox, so a question the notes
 * answer is not held just for its follow-up.
 */
export function questionAbout(messages: { role: string; content: string }[]): string {
  const last = messages[messages.length - 1]?.content ?? "";
  if (last.trim() !== FULL_ANSWER_REQUEST) return last;
  const prev = [...messages.slice(0, -1)].reverse().find((m) => m.role === "user")?.content ?? "";
  return prev.trim() ? prev : last;
}

/**
 * The answer as the tutor and the student read it in the inbox: in text mode the written part only (the short spoken
 * summary after SPEAK_MARKER would repeat it), in voice mode the spoken reply and its notes.
 */
export function storedAnswer(full: string, voice: boolean): string {
  if (voice) return full.replace(SPEAK_MARKER, "\n").replace(NOTES_MARKER, "\n").trim();
  const i = full.indexOf(SPEAK_MARKER);
  return (i < 0 ? full : full.slice(0, i)).trim();
}
