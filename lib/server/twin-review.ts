// The background check on new knowledge cards (docs/TWIN_PLAN.md, "knowledge that can be wrong"):
//   - fact check: does the card disagree with the standard textbook (NCERT, JEE/NEET/board level)?
//   - contradiction: does it disagree with another of the teacher's cards on the same topic?
// It only flags. The card's words are never changed: the teacher decides (lib/twin.ts reviewList, components/TwinCheck).
// Runs after the response (next/server after()), a few cards per model call. Without a model it does nothing.
import { completeText, type Provider } from "./llm";
import { buildCardIndex, listCards, searchCards, setFlag } from "./teacher-knowledge";
import { extractionProvider } from "./twin-extract";
import type { CardFlag, KnowledgeCard } from "../twin";

/** Cards not fact-checked: the teacher's advice, how they talk and their rules are theirs to decide. */
const NO_FACT_CHECK = new Set(["opinion", "style", "boundary"]);
const PER_CALL = 6;
const MAX_CARDS = 18;

const SYSTEM = `You check an Indian teacher's knowledge cards (for JEE, NEET and Class 9-12 boards) before their AI assistant uses them.
For each numbered NEW card you get its text and some of the teacher's EXISTING cards on the same topic.
Answer ONLY with a JSON array, one object per new card: {"n": number, "wrong": string or null, "conflict": existing card id or null, "why": string or null}.
- "wrong": set only when the new card states something that is clearly incorrect by the standard textbook (NCERT and standard JEE/NEET references): a wrong formula, value, unit, sign, definition or law. Give the correct statement in one short sentence. Simplifications, analogies, teaching tricks, opinions, Hinglish, informal wording and missing detail are NOT wrong. If unsure, null.
- "conflict": the id of an existing card that says the opposite or gives a different value/formula for the same thing, so both cannot be right. Different explanations of the same correct idea are NOT a conflict. If none, null.
- "why": for a conflict, one short sentence saying what differs. Otherwise null.
Never set "wrong" for a card whose "fact check" is "no".`;

interface Verdict {
  n: number;
  wrong: string | null;
  conflict: string | null;
  why: string | null;
}

export function parseVerdicts(reply: string): Verdict[] {
  const a = reply.indexOf("[");
  const b = reply.lastIndexOf("]");
  if (a < 0 || b <= a) return [];
  try {
    const arr = JSON.parse(reply.slice(a, b + 1)) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
      .map((v) => ({
        n: Number(v.n),
        wrong: typeof v.wrong === "string" && v.wrong.trim() ? v.wrong.trim().slice(0, 300) : null,
        conflict: v.conflict === null || v.conflict === undefined || v.conflict === "" ? null : String(v.conflict).replace(/^#/, ""),
        why: typeof v.why === "string" && v.why.trim() ? v.why.trim().slice(0, 300) : null,
      }))
      .filter((v) => Number.isInteger(v.n));
  } catch {
    return [];
  }
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);
const show = (c: KnowledgeCard) => `[${c.kind}] ${c.topic ? `${c.topic}: ` : ""}${c.question ? `(Q: ${clip(c.question, 150)}) ` : ""}${clip(c.body.replace(/\s+/g, " "), 700)}`;

/** Check new cards against the textbook and the teacher's other cards; flag what looks wrong. Never throws. */
export async function reviewNewCards(teacherId: string, fresh: KnowledgeCard[], opts: { provider?: Provider | null; timeoutMs?: number } = {}): Promise<number> {
  const p = opts.provider === undefined ? extractionProvider() : opts.provider;
  const todo = fresh.filter((c) => c.kind !== "style").slice(0, MAX_CARDS);
  if (!p || !todo.length) return 0;
  let flagged = 0;
  try {
    const freshIds = new Set(fresh.map((c) => c.id));
    const all = await listCards(teacherId);
    // Compare with the cards that were there before (and the teacher's other new cards from an earlier batch).
    const idx = buildCardIndex(all.filter((c) => !freshIds.has(c.id)));
    const sameTopic = (c: KnowledgeCard) => all.filter((o) => o.id !== c.id && !freshIds.has(o.id) && c.topic && o.topic.toLowerCase() === c.topic.toLowerCase());
    for (let i = 0; i < todo.length; i += PER_CALL) {
      const batch = todo.slice(i, i + PER_CALL);
      const known = new Map<string, KnowledgeCard>();
      const blocks = batch.map((c, j) => {
        const hits = searchCards(idx, `${c.topic} ${c.question} ${c.body}`, 3).map((s) => s.id.replace(/^teacher-card-/, ""));
        const near = [...new Set([...sameTopic(c).map((o) => o.id), ...hits])]
          .map((id) => all.find((o) => o.id === id))
          .filter((o): o is KnowledgeCard => !!o && o.kind !== "style")
          .slice(0, 3);
        for (const o of near) known.set(o.id, o);
        return [
          `NEW ${j + 1} (fact check: ${NO_FACT_CHECK.has(c.kind) ? "no" : "yes"}): ${show(c)}`,
          near.length ? near.map((o) => `  EXISTING id ${o.id}: ${show(o)}`).join("\n") : "  (no existing cards on this topic)",
        ].join("\n");
      });
      let reply: string;
      try {
        reply = await completeText(p, [{ role: "system", content: SYSTEM }, { role: "user", content: blocks.join("\n\n") }], { maxTokens: 1200, timeoutMs: opts.timeoutMs ?? 40_000 });
      } catch (e) {
        console.warn("[twin-review]", (e as Error).message);
        continue;
      }
      for (const v of parseVerdicts(reply)) {
        const c = batch[v.n - 1];
        if (!c) continue;
        let flag: CardFlag | null = null;
        if (v.wrong && !NO_FACT_CHECK.has(c.kind)) flag = { kind: "wrong", note: v.wrong };
        else if (v.conflict && known.has(v.conflict)) flag = { kind: "conflict", note: v.why ?? "These two cards say different things.", withId: v.conflict };
        if (!flag) continue;
        await setFlag(teacherId, c.id, flag);
        flagged++;
      }
    }
  } catch (e) {
    console.warn("[twin-review]", (e as Error).message);
  }
  return flagged;
}
