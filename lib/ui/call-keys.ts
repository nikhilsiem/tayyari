// Keyboard control for a live voice call (students on a laptop, and anyone who can't use a mouse or touch).
// The pure part (which key does what) is here and tested; VoiceCall wires it to the window.
import type { LanguageCode } from "@/lib/types";

export type CallKeyAction = "start" | "interrupt" | "mute" | "type" | "captions" | "voiceOnly" | "help" | "closeHelp";

export interface CallKeyContext {
  live: boolean;
  speaking: boolean;
  /** A sheet or dialog (typing, primer) is open: it owns the keyboard. */
  overlay: boolean;
  helpOpen: boolean;
}

export interface KeyLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  repeat?: boolean;
  /** Tag name of the focused element, upper case (e.g. "BUTTON"), and whether it is editable. */
  targetTag?: string;
  targetEditable?: boolean;
}

const ACTIVATES_ON_SPACE = new Set(["BUTTON", "A", "SELECT", "SUMMARY", "INPUT", "TEXTAREA"]);

/** What a key press should do in the call screen, or null to let the browser handle it. */
export function callKeyAction(e: KeyLike, c: CallKeyContext): CallKeyAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return null;
  if (e.targetEditable || e.targetTag === "INPUT" || e.targetTag === "TEXTAREA" || e.targetTag === "SELECT") return null;
  if (c.overlay) return null;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (c.helpOpen && k === "Escape") return "closeHelp";
  // Space and Enter on a focused button already press that button.
  const onControl = !!e.targetTag && ACTIVATES_ON_SPACE.has(e.targetTag);
  if (!c.live) {
    if ((k === "Enter" || k === " ") && !onControl) return "start";
    return null;
  }
  switch (k) {
    case " ":
      if (onControl) return null;
      return c.speaking ? "interrupt" : "mute";
    case "Escape":
      return c.speaking ? "interrupt" : null;
    case "m":
      return "mute";
    case "t":
      return "type";
    case "c":
      return "captions";
    case "v":
      return "voiceOnly";
    case "?":
    case "h":
      return "help";
    default:
      return null;
  }
}

/** aria-keyshortcuts values for the call buttons. */
export const CALL_KEYS = { mute: "M", type: "T", captions: "C", voiceOnly: "V", interrupt: "Space Escape", help: "?" } as const;

const en = {
  shortcuts: "Keyboard shortcuts",
  shortcutsHint: "Press ? for keyboard shortcuts",
  close: "Close",
  start: "Start the call",
  interrupt: "Stop the teacher talking",
  mute: "Mute or unmute your mic",
  type: "Type a question",
  captions: "Captions on or off",
  voiceOnly: "Voice only on or off",
  help: "Show or hide this list",
  endCall: "End the call: Tab to the red button, then Enter",
  muted: "Mic muted",
  unmuted: "Mic on",
  captionsOn: "Captions on",
  captionsOff: "Captions off",
  voiceOnlyOn: "Voice only on",
  voiceOnlyOff: "Voice only off",
  interrupted: "Stopped. Go ahead and speak.",
  space: "Space",
  esc: "Esc",
  or: "or",
};
type Keys = keyof typeof en;

const hi: Record<Keys, string> = {
  shortcuts: "कीबोर्ड शॉर्टकट",
  shortcutsHint: "कीबोर्ड शॉर्टकट के लिए ? दबाएँ",
  close: "बंद करें",
  start: "कॉल शुरू करें",
  interrupt: "टीचर को बीच में रोकें",
  mute: "माइक बंद या चालू करें",
  type: "सवाल टाइप करें",
  captions: "कैप्शन चालू या बंद",
  voiceOnly: "सिर्फ़ आवाज़ चालू या बंद",
  help: "यह सूची दिखाएँ या छिपाएँ",
  endCall: "कॉल खत्म करें: Tab से लाल बटन पर जाएँ, फिर Enter",
  muted: "माइक बंद",
  unmuted: "माइक चालू",
  captionsOn: "कैप्शन चालू",
  captionsOff: "कैप्शन बंद",
  voiceOnlyOn: "सिर्फ़ आवाज़ चालू",
  voiceOnlyOff: "सिर्फ़ आवाज़ बंद",
  interrupted: "रुक गए। अब आप बोलिए।",
  space: "Space",
  esc: "Esc",
  or: "या",
};

/** English and Hindi; the other app languages show English here until translated. */
export function tk(lang: LanguageCode, key: Keys): string {
  return (lang.startsWith("hi") ? hi : en)[key];
}
