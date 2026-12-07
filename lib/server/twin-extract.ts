// Turns a teacher's own words (an interview answer, a chunk of notes, a correction) into knowledge cards with the LLM.
// Keeps the teacher's wording (Hinglish stays Hinglish). Without an LLM, or if it fails, the text becomes one card as is,
// so nothing the teacher said is lost.
import { backupProvider, completeText, reasoningProvider, type Provider } from "./llm";
import { CARD_KINDS, cleanCard, type CardInput, type CardKind, type CardSource } from "../twin";

export interface ExtractHint {
  /** The interview question this answers, if any. */
  question?: string;
  /** Card kinds this text usually gives. */
  yields?: CardKind[];
  teacherName: string;
  subjects: string[];
}

const SYSTEM = `You turn a teacher's own words into "knowledge cards" for their AI teaching assistant.
Return ONLY a JSON array, no prose. Each card: {"kind": one of ${CARD_KINDS.map((k) => `"${k}"`).join(", ")}, "topic": short topic name, "body": the content}.
Kinds:
- method: how the teacher explains a topic (their steps, their order, their analogy)
- mistake: a mistake students make and how the teacher fixes it
- example: a real-life example, trick or mnemonic the teacher uses
- fact: a definition, formula, value or rule as the teacher states it
- opinion: the teacher's advice (study, exam, motivation)
- qa: a specific question and the teacher's answer
- style: how the teacher talks (phrases, language mix, how they open and close). topic must be "".
- boundary: something the AI must not do, or questions it must send to the teacher. topic must be "".
Rules:
- Keep the teacher's own wording, language and script (Hinglish stays Hinglish). Do not add facts they did not say. Fix only obvious transcription errors.
- One idea per card. "body" at most 600 characters, written in first person as the teacher ("I explain...", "Main bolta hoon...").
- "topic" is the syllabus topic in English, 1-4 words ("Projectile motion", "Ohm's law", "Mole concept"), the same name for cards on the same topic.
- Skip filler, greetings and anything not useful to a student. Between 1 and 12 cards.`;

export function extractionProvider(): Provider | null {
  return reasoningProvider() ?? backupProvider();
}

/** Parse the model's reply into clean cards (tolerates code fences and prose around the array). */
export function parseCards(reply: string, source: CardSource): CardInput[] {
  const start = reply.indexOf("[");
  const end = reply.lastIndexOf("]");
  if (start < 0 || end <= start) return [];
  let arr: unknown;
  try {
    arr = JSON.parse(reply.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .slice(0, 12)
    .map((c) => cleanCard(c, source))
    .filter((c): c is CardInput => !!c)
    .map((c) => (c.kind === "style" || c.kind === "boundary" ? { ...c, topic: "" } : c));
}

/** The text as one card, when no model is available. */
export function fallbackCard(text: string, hint: ExtractHint, source: CardSource): CardInput[] {
  const kind = hint.yields?.[0] ?? "fact";
  const firstLine = text.trim().split(/\n|(?<=[.?!।])\s/)[0] ?? "";
  const topic = kind === "style" || kind === "boundary" ? "" : firstLine.replace(/^#+\s*/, "").slice(0, 60);
  const c = cleanCard({ kind, topic, body: text.trim().slice(0, 1500) }, source);
  return c ? [c] : [];
}

export async function extractCards(text: string, hint: ExtractHint, source: CardSource, opts: { timeoutMs?: number; provider?: Provider | null } = {}): Promise<{ cards: CardInput[]; usedModel: boolean }> {
  const clean = text.trim().slice(0, 6000);
  if (clean.length < 3) return { cards: [], usedModel: false };
  const p = opts.provider === undefined ? extractionProvider() : opts.provider;
  if (!p) return { cards: fallbackCard(clean, hint, source), usedModel: false };
  const user = [
    `Teacher: ${hint.teacherName}. Subjects: ${hint.subjects.join(", ") || "science"}.`,
    hint.question ? `They were asked: "${hint.question}"` : "",
    hint.yields?.length ? `This usually gives cards of kind: ${hint.yields.join(", ")}.` : "",
    `Their words:\n"""\n${clean}\n"""`,
  ]
    .filter(Boolean)
    .join("\n");
  try {
    const reply = await completeText(p, [{ role: "system", content: SYSTEM }, { role: "user", content: user }], { maxTokens: 2500, timeoutMs: opts.timeoutMs ?? 40_000 });
    const cards = parseCards(reply, source);
    return cards.length ? { cards, usedModel: true } : { cards: fallbackCard(clean, hint, source), usedModel: false };
  } catch (e) {
    console.warn("[twin-extract]", (e as Error).message);
    return { cards: fallbackCard(clean, hint, source), usedModel: false };
  }
}
