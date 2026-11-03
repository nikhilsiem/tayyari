import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "../types";
import { SPEAK_MARKER } from "../types";
import { chooseRoute, streamChat } from "./llm";
import type { Provider } from "./llm";
import {
  allowAllBudget,
  classifierMessages,
  estimateCascadeInr,
  POLICY,
  classifyDifficulty,
  NOTE_CHECKED,
  NOTE_ESCALATING,
  NOTE_ESCALATION_FAILED,
  parseClassifierReply,
  routerMode,
  setBudgetGuard,
  startCascade,
  type CascadeDeps,
  type CascadePlan,
} from "./router";

const user = (content: string, image?: string): ChatMessage[] => [{ role: "system", content: "sys" }, { role: "user", content, ...(image ? { image } : {}) }];

// A JEE Advanced style stem (original wording) and a handful of ordinary doubts.
const HARD_Q =
  "Let a uniform solid sphere of mass 2 kg and radius 0.5 m roll without slipping down a rough incline of angle 30 degrees and length 4.5 m, starting from rest. A thin ring of the same mass and radius is released from the same height on a smooth incline of the same angle. Find the ratio of the times taken by the sphere and the ring to reach the bottom, given that g = 10 m/s^2. One or more options may be correct.\n\n(A) 1.2\n\n(B) 0.84\n\n(C) 0.5\n\n(D) 1.4";
const BORDERLINE_Q =
  "A solid sphere of mass 2 kg and radius 0.5 m rolls without slipping down a 30 degree incline of length 4.5 m. Using the moment of inertia, find its speed at the bottom.";
const EASY = [
  "Newton ka doosra niyam kya hai?",
  "What is photosynthesis?",
  "explain the difference between mitosis and meiosis",
  "mujhe thermodynamics ka first law samjhao",
  "A car accelerates from rest at 2 m/s^2 for 5 s. Find the distance.",
  "give me a study plan for NEET biology",
  "I did not understand the last step, can you repeat?",
];

describe("classifyDifficulty", () => {
  it("calls JEE Advanced style problems hard", () => {
    const d = classifyDifficulty(HARD_Q);
    expect(d.level).toBe("hard");
    expect(d.kind).toBe("option");
    expect(d.reasons.length).toBeGreaterThan(0);
  });
  it("keeps conceptual and short questions easy", () => {
    for (const q of EASY) expect(classifyDifficulty(q).level, q).toBe("easy");
  });
  it("detects numeric questions and handles empty input", () => {
    expect(classifyDifficulty("Find the value of x").kind).toBe("numeric");
    expect(classifyDifficulty("")).toMatchObject({ level: "easy", score: 0 });
  });
  it("a long exam problem containing words like 'why' or 'list' is still hard", () => {
    const long = `${HARD_Q} Explain why you chose the option and list the steps.`;
    expect(classifyDifficulty(long).level).toBe("hard");
  });
});

describe("router mode and classifier helpers", () => {
  it("defaults to cascade; ROUTER_MODE=simple switches back", () => {
    expect(routerMode({})).toBe("cascade");
    expect(routerMode({ ROUTER_MODE: "simple" })).toBe("simple");
    expect(routerMode({ ROUTER_MODE: " Simple " })).toBe("simple");
    expect(routerMode({ ROUTER_MODE: "banana" })).toBe("cascade");
  });
  it("parses the tiny classifier reply", () => {
    expect(parseClassifierReply("HARD")).toBe("hard");
    expect(parseClassifierReply("easy.")).toBe("easy");
    expect(parseClassifierReply("")).toBe("easy");
    expect(classifierMessages("x".repeat(5000))[1]!.content.length).toBe(1200);
  });
});

describe("cascade routing decisions", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    for (const k of ["SARVAM_API_KEY", "REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL", "ROUTER_MODE", "ROUTER_LLM_CLASSIFIER", "ROUTER_FIRST_TIER"]) delete process.env[k];
    process.env.SARVAM_API_KEY = "test";
  });
  afterEach(() => {
    process.env = { ...saved };
    setBudgetGuard(null);
  });
  it("hard typed question: glm5.3-flash streams, the Sarvam conversational model cross-checks, a stronger tier is held back", () => {
    const r = chooseRoute(user(HARD_Q))!;
    expect(r.plan).toBeDefined();
    const plan = r.plan!;
    expect(r.primary).toBe(plan.first);
    expect(plan.first.model).toBe("glm5.3-flash");
    expect(plan.checkers).toHaveLength(1);
    expect(plan.checkers[0]!.model).toBe("sarvam-105b-conversations");
    expect(plan.checkers[0]!.maxTokens).toBe(POLICY.checkerMaxTokens);
    expect(plan.escalation?.model).toBe("deepseekv4.1-flash-1017");
    expect(r.fallback?.model).toBe("sarvam-105b-conversations");
    expect(estimateCascadeInr(plan)).toBeLessThan(0.3);
  });
  it("ROUTER_FIRST_TIER=deep streams Sarvam 105B and checks with glm5.3-flash instead", () => {
    process.env.ROUTER_FIRST_TIER = "deep";
    const plan = chooseRoute(user(HARD_Q))!.plan!;
    expect(plan.first.model).toBe("sarvam-105b");
    expect(plan.checkers[0]!.model).toBe("glm5.3-flash");
  });
  it("ordinary doubts stay on the fast model with no plan", () => {
    for (const q of EASY) {
      const r = chooseRoute(user(q))!;
      expect(r.plan, q).toBeUndefined();
      expect(r.primary.model).toBe("sarvam-105b-conversations");
    }
  });
  it("voice mode stays on the fast model even for a hard problem", () => {
    const r = chooseRoute(user(HARD_Q), { voice: true })!;
    expect(r.plan).toBeUndefined();
    expect(r.primary.model).toBe("sarvam-105b-conversations");
  });
  it("photos keep going to the vision model", () => {
    const r = chooseRoute(user(HARD_Q, "data:image/png;base64,AA"))!;
    expect(r.primary.id).toBe("sarvam-vision");
    expect(r.plan).toBeUndefined();
  });
  it("ROUTER_MODE=simple never builds a plan", () => {
    process.env.ROUTER_MODE = "simple";
    expect(chooseRoute(user(HARD_Q))!.plan).toBeUndefined();
  });
  it("a configured external reasoning provider becomes the escalation tier", () => {
    Object.assign(process.env, { REASONING_API_BASE: "https://r.example/v1", REASONING_API_KEY: "g", REASONING_MODEL: "openai/gpt-oss-120b" });
    expect(chooseRoute(user(HARD_Q))!.plan!.escalation!.id).toBe("reasoning");
  });
  it("borderline questions are easy unless the LLM tie-break says hard", () => {
    expect(classifyDifficulty(BORDERLINE_Q).level).toBe("borderline");
    expect(chooseRoute(user(BORDERLINE_Q))!.plan).toBeUndefined();
    expect(chooseRoute(user(BORDERLINE_Q), { forceHard: true })!.plan).toBeDefined();
  });
});

/* ----------------------------------------------------------------------------------------- */

const prov = (id: Provider["id"], model: string): Provider => ({ id, url: `https://x/${model}`, model, headers: {}, vision: false });
const plan = (over: Partial<CascadePlan> = {}): CascadePlan => ({
  difficulty: { level: "hard", score: 6, kind: "option", reasons: [] },
  first: prov("sarvam-deep", "first"),
  checkers: [prov("sarvam-flash", "checker")],
  escalation: prov("sarvam-strong", "strong"),
  waitMs: 50,
  threshold: 0.7,
  ...over,
});
async function* chunks(parts: string[]) {
  for (const p of parts) yield p;
}
const tutor = (ans: string) => `Step 1 ... \n**Final answer:** ${ans}\nQuick check?\n${SPEAK_MARKER}\nSpoken summary for ${ans}.`;
async function collect(g: AsyncGenerator<string>): Promise<string> {
  let s = "";
  for await (const c of g) s += c;
  return s;
}
function deps(map: { first?: string[] | Error; second?: string[] | Error; checker?: string | Error | "never" }): CascadeDeps & { opened: string[]; solved: string[] } {
  const opened: string[] = [];
  const solved: string[] = [];
  return {
    opened,
    solved,
    openStream: async (p) => {
      opened.push(p.model);
      const v = p.model === "first" ? map.first : map.second;
      if (!v || v instanceof Error) throw v ?? new Error("no stream");
      return chunks(v);
    },
    solve: async (p) => {
      solved.push(p.model);
      const c = map.checker;
      if (c === "never") return new Promise<string>(() => undefined);
      if (!c || c instanceof Error) throw c ?? new Error("down");
      return c;
    },
  };
}

describe("startCascade", () => {
  it("streams the first answer, adds a cross-checked note and releases the spoken summary when the checker agrees", async () => {
    // The marker is split across chunks to exercise the hold-back buffer.
    const text = tutor("B");
    const cut = text.indexOf(SPEAK_MARKER) + 4;
    const d = deps({ first: [text.slice(0, 10), text.slice(10, cut), text.slice(cut)], checker: "work\nFINAL ANSWER: B" });
    const { stream, trace } = await startCascade(plan(), [], "Q", d);
    const first = await stream.next();
    expect(first.value).not.toContain(SPEAK_MARKER); // text is visible before the check is done
    const rest = await collect(stream);
    const out = first.value + rest;
    expect(out).toBe(text.slice(0, text.indexOf(SPEAK_MARKER)) + NOTE_CHECKED + text.slice(text.indexOf(SPEAK_MARKER)));
    expect(trace.outcome).toBe("checked");
    expect(d.opened).toEqual(["first"]);
    expect(d.solved).toEqual(["checker"]);
  });
  it("on disagreement shows a note and streams the escalation answer, dropping the first spoken summary", async () => {
    const d = deps({ first: [tutor("B")], second: [tutor("C")], checker: "FINAL ANSWER: C" });
    const { stream, trace } = await startCascade(plan(), [], "Q", d);
    const out = await collect(stream);
    expect(out).toContain("**Final answer:** B");
    expect(out).toContain(NOTE_ESCALATING);
    expect(out).toContain("**Final answer:** C");
    expect(out).not.toContain("Spoken summary for B");
    expect(out.endsWith("Spoken summary for C.")).toBe(true);
    expect(out.split(SPEAK_MARKER)).toHaveLength(2); // exactly one spoken summary reaches the client
    expect(trace.outcome).toBe("escalated");
    expect(trace.tiers).toEqual(["first", "checker", "strong"]);
  });
  it("falls back to the first answer with a note when the escalation tier fails", async () => {
    const d = deps({ first: [tutor("B")], second: new Error("429"), checker: "FINAL ANSWER: C" });
    const { stream, trace } = await startCascade(plan(), [], "Q", d);
    const out = await collect(stream);
    expect(out).toContain(NOTE_ESCALATION_FAILED);
    expect(out).toContain("Spoken summary for B");
    expect(trace.outcome).toBe("escalation-failed");
  });
  it("never escalates when the budget guard says no-escalation", async () => {
    const d = deps({ first: [tutor("B")], checker: "FINAL ANSWER: C" });
    const { stream, trace } = await startCascade(plan(), [], "Q", d, { decision: { mode: "no-escalation", reason: "daily cap" } });
    const out = await collect(stream);
    expect(d.opened).toEqual(["first"]);
    expect(out).toContain("Spoken summary for B");
    expect(trace.outcome).toBe("no-escalation-budget");
  });
  it("releases the first answer unchecked when the checker fails, returns nothing parsable, or is too slow", async () => {
    for (const checker of [new Error("down"), "I cannot solve it", "never" as const]) {
      const d = deps({ first: [tutor("B")], checker });
      const { stream, trace } = await startCascade(plan({ waitMs: 20 }), [], "Q", d);
      const out = await collect(stream);
      expect(out).toBe(tutor("B"));
      expect(trace.outcome).toBe("unchecked");
      expect(d.opened).toEqual(["first"]);
    }
  });
  it("passes through answers with no final answer (proofs, explanations) without escalating", async () => {
    const d = deps({ first: ["A long explanation.\n", SPEAK_MARKER, "\nSummary."], checker: "FINAL ANSWER: B" });
    const { stream, trace } = await startCascade(plan(), [], "Q", d);
    expect(await collect(stream)).toBe(`A long explanation.\n${SPEAK_MARKER}\nSummary.`);
    expect(trace.outcome).toBe("unverifiable");
  });
  it("handles an answer with no spoken-summary marker", async () => {
    const d = deps({ first: ["**Final answer:** ", "B"], checker: "FINAL ANSWER: B" });
    const { stream } = await startCascade(plan(), [], "Q", d);
    const out = await collect(stream);
    expect(out).toContain("**Final answer:** B");
    expect(out).toContain(NOTE_CHECKED);
  });
  it("rejects when the first tier cannot start so the caller can use its fallback", async () => {
    const d = deps({ first: new Error("500"), checker: "FINAL ANSWER: B" });
    await expect(startCascade(plan(), [], "Q", d)).rejects.toThrow("500");
  });
  it("starts the checkers in parallel with the first stream", async () => {
    const order: string[] = [];
    const d: CascadeDeps = {
      openStream: async () => {
        order.push("open");
        return chunks([tutor("B")]);
      },
      solve: async () => {
        order.push("solve");
        return "FINAL ANSWER: B";
      },
    };
    await startCascade(plan(), [], "Q", d);
    expect(order).toEqual(["solve", "open"]);
  });
});

describe("streamChat in cascade mode (mocked fetch)", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    for (const k of ["REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL", "ROUTER_MODE"]) delete process.env[k];
    process.env.SARVAM_API_KEY = "sk-test";
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });
  afterEach(() => {
    process.env = { ...saved };
    setBudgetGuard(null);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const sseOf = (text: string) => {
    const enc = new TextEncoder();
    const body = `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n`;
    return new Response(new ReadableStream({ start: (c) => (c.enqueue(enc.encode(body)), c.close()) }));
  };
  const jsonOf = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }));
  function mockFetch(answers: Record<string, string>) {
    const calls: { model: string; stream: boolean; url: string }[] = [];
    const f = vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string);
      calls.push({ model: body.model, stream: !!body.stream, url });
      const a = answers[body.model] ?? "FINAL ANSWER: ?";
      return body.stream ? sseOf(a) : jsonOf(a);
    });
    vi.stubGlobal("fetch", f);
    return calls;
  }

  it("agreeing tiers: two calls, no escalation, budget guard sees the spend", async () => {
    const calls = mockFetch({ "glm5.3-flash": tutor("B"), "sarvam-105b-conversations": "FINAL ANSWER: B" });
    const record = vi.fn();
    setBudgetGuard({ authorize: () => ({ mode: "full" }), record });
    const { provider, stream } = await streamChat(user(HARD_Q), { studentId: "s1" });
    const text = await collect(stream);
    await new Promise((r) => setTimeout(r, 0));
    expect(provider.model).toBe("glm5.3-flash");
    expect(text).toContain(NOTE_CHECKED);
    expect(calls.map((c) => c.model).sort()).toEqual(["glm5.3-flash", "sarvam-105b-conversations"]);
    expect(calls.find((c) => c.model === "glm5.3-flash")!.url).toContain("/v2/");
    expect(calls.find((c) => c.model === "sarvam-105b-conversations")!.stream).toBe(false);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ studentId: "s1", tiers: ["glm5.3-flash", "sarvam-105b-conversations"] }));
    expect(record.mock.calls[0]![0].spentInr).toBeGreaterThan(0);
  });
  it("disagreeing tiers: the strong tier is called and its answer is appended", async () => {
    const calls = mockFetch({ "glm5.3-flash": tutor("B"), "sarvam-105b-conversations": "FINAL ANSWER: C", "deepseekv4.1-flash-1017": tutor("C") });
    const { stream } = await streamChat(user(HARD_Q));
    const text = await collect(stream);
    expect(calls.map((c) => c.model)).toContain("deepseekv4.1-flash-1017");
    expect(text).toContain(NOTE_ESCALATING);
    expect(text.endsWith("Spoken summary for C.")).toBe(true);
  });
  it("budget guard fast-only: only the fast conversations model is called", async () => {
    const calls = mockFetch({ "sarvam-105b-conversations": "A quick answer." });
    setBudgetGuard({ authorize: () => ({ mode: "fast-only", reason: "daily budget used" }), record: vi.fn() });
    const { stream } = await streamChat(user(HARD_Q));
    expect(await collect(stream)).toBe("A quick answer.");
    expect(calls.map((c) => c.model)).toEqual(["sarvam-105b-conversations"]);
  });
  it("falls back to the fast model when the first tier cannot start", async () => {
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string);
      if (body.model === "sarvam-105b-conversations") return body.stream ? sseOf("fast answer") : jsonOf("FINAL ANSWER: B");
      return new Response("down", { status: 500 });
    });
    vi.stubGlobal("fetch", f);
    const { provider, stream } = await streamChat(user(HARD_Q));
    expect(await collect(stream)).toBe("fast answer");
    expect(provider.id).toBe("sarvam");
  });
  it("easy questions make exactly one call to the fast model", async () => {
    const calls = mockFetch({ "sarvam-105b-conversations": "Force equals mass times acceleration." });
    const { stream } = await streamChat(user("Newton ka doosra niyam kya hai?"));
    await collect(stream);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.model).toBe("sarvam-105b-conversations");
  });
  it("voice mode: one call to the fast model even for a hard problem", async () => {
    const calls = mockFetch({ "sarvam-105b-conversations": "Achha, dekho." });
    const { stream } = await streamChat(user(HARD_Q), { mode: "voice" });
    await collect(stream);
    expect(calls.map((c) => c.model)).toEqual(["sarvam-105b-conversations"]);
  });
  it("optional LLM tie-break for borderline questions (ROUTER_LLM_CLASSIFIER=1)", async () => {
    process.env.ROUTER_LLM_CLASSIFIER = "1";
    const calls = mockFetch({ "sarvam-105b-conversations": "HARD", "glm5.3-flash": tutor("5") });
    const { stream } = await streamChat(user(BORDERLINE_Q));
    await collect(stream);
    expect(calls.map((c) => c.model)).toEqual(expect.arrayContaining(["sarvam-105b-conversations", "glm5.3-flash"]));
    expect(calls[0]!.model).toBe("sarvam-105b-conversations"); // the 8-token classifier call comes first
  });
  it("tie-break answering EASY (or failing) keeps the single fast call", async () => {
    process.env.ROUTER_LLM_CLASSIFIER = "1";
    const calls = mockFetch({ "sarvam-105b-conversations": "EASY" });
    await collect((await streamChat(user(BORDERLINE_Q))).stream);
    // classifier call + the answer call, both on the fast model, nothing else
    expect(new Set(calls.map((c) => c.model))).toEqual(new Set(["sarvam-105b-conversations"]));
  });
  it("without the flag the tie-break is never called", async () => {
    const calls = mockFetch({ "sarvam-105b-conversations": "answer" });
    await collect((await streamChat(user(BORDERLINE_Q))).stream);
    expect(calls).toHaveLength(1);
  });
});

describe("default budget guard", () => {
  it("allows everything", async () => {
    expect(await allowAllBudget.authorize({ difficulty: classifyDifficulty(HARD_Q), estimateInr: 1 })).toEqual({ mode: "full" });
  });
});
