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
  checkedTitle: "{name} checked your answer",
  showFull: "Show me the full answer",
  heldTag: "With {name} to check",
  youAsked: "You asked",
  gotIt: "Got it",
  practise: "Practise with {name}",
  topic: "Which topic?",
  topicPh: "e.g. Projectile motion",
  start: "Start",
  viva: "Viva",
  vivaHint: "Oral test, one question at a time",
  quiz: "Quiz me",
  quizHint: "5 questions, then your score",
  teachBack: "I explain, you check",
  teachBackHint: "Explain it back; get corrected",
  vivaMsg: "Take my viva on {topic}, the way you do in class. Ask me one question at a time and wait for my answer. After each answer, tell me what was right and what was missing, then ask the next one, a little harder.",
  quizMsg: "Quiz me on {topic}: 5 exam-style questions, one at a time. Wait for my answer each time, tell me if it is right with a one-line reason, and give my score out of 5 at the end.",
  teachBackMsg: "I want to explain {topic} to you in my own words. Listen, then tell me exactly what I got right, what I got wrong and what I missed, the way you would in class. Start by asking me to begin.",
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
  checkedTitle: "{name} ने आपका जवाब जाँच लिया",
  showFull: "पूरा हल दिखाओ",
  heldTag: "{name} जाँच रहे हैं",
  youAsked: "आपने पूछा",
  gotIt: "ठीक है",
  practise: "{name} के साथ अभ्यास करें",
  topic: "कौन सा टॉपिक?",
  topicPh: "जैसे प्रोजेक्टाइल मोशन",
  start: "शुरू करें",
  viva: "वाइवा",
  vivaHint: "मौखिक टेस्ट, एक-एक सवाल",
  quiz: "क्विज़",
  quizHint: "5 सवाल, फिर स्कोर",
  teachBack: "मैं समझाऊँ, आप जाँचें",
  teachBackHint: "खुद समझाइए, गलती सुधरवाइए",
  vivaMsg: "{topic} पर मेरा वाइवा लीजिए, जैसे आप क्लास में लेते हैं। एक बार में एक सवाल पूछिए और मेरे जवाब का इंतज़ार कीजिए। हर जवाब के बाद बताइए क्या सही था और क्या छूट गया, फिर अगला थोड़ा कठिन सवाल पूछिए।",
  quizMsg: "{topic} पर मेरा क्विज़ लीजिए: परीक्षा जैसे 5 सवाल, एक-एक करके। हर बार मेरे जवाब का इंतज़ार कीजिए, एक लाइन में बताइए सही है या नहीं, और आखिर में 5 में से मेरा स्कोर बताइए।",
  teachBackMsg: "मैं {topic} अपने शब्दों में आपको समझाना चाहता/चाहती हूँ। सुनिए, फिर बताइए मैंने क्या सही कहा, क्या गलत और क्या छोड़ दिया, जैसे आप क्लास में बताते हैं। पहले मुझे शुरू करने को कहिए।",
};

export function tw(lang: LanguageCode, key: Key, name = "", topic = ""): string {
  return (lang.startsWith("hi") ? hi : en)[key].replaceAll("{name}", name).replaceAll("{topic}", topic);
}
