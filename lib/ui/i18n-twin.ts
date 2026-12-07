// Student-facing strings for the teacher twin features. English and Hindi; other languages show English until translated.
import type { LanguageCode } from "@/lib/types";

const en = {
  ask: "Ask {name}",
  askTitle: "Send this to {name}?",
  askBody: "{name} gets your question and this answer, and replies here. Your name and number are not shared.",
  askSend: "Send to {name}",
  asked: "Sent to {name}. Their reply will show up here.",
  cancel: "Cancel",
  replyTitle: "{name} replied",
  correctionTitle: "{name} corrected an answer",
  youAsked: "You asked",
  gotIt: "Got it",
};
type Key = keyof typeof en;
const hi: Record<Key, string> = {
  ask: "{name} से पूछें",
  askTitle: "यह {name} को भेजें?",
  askBody: "{name} को आपका सवाल और यह जवाब मिलेगा, और जवाब यहीं आएगा। आपका नाम और नंबर नहीं दिखेगा।",
  askSend: "{name} को भेजें",
  asked: "{name} को भेज दिया। उनका जवाब यहीं दिखेगा।",
  cancel: "रहने दें",
  replyTitle: "{name} ने जवाब दिया",
  correctionTitle: "{name} ने एक जवाब सुधारा",
  youAsked: "आपने पूछा",
  gotIt: "ठीक है",
};

export function tw(lang: LanguageCode, key: Key, name = ""): string {
  return (lang.startsWith("hi") ? hi : en)[key].replaceAll("{name}", name);
}
