import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  analyze,
  buildAliasMatcher,
  buildIndex,
  deserializeIndex,
  expandAliases,
  isEnglishQuery,
  searchEx,
  serializeIndex,
  stem,
  type NoteLike,
} from "./kb-index";
import { cleanKeywords, resetRewriteCache, rewriteQuery } from "./query-rewrite";
import { loadNotes, loadQuestions } from "./retrieval";
import { buildMessages } from "../prompts";

describe("stem / analyze", () => {
  it("conflates simple English inflections", () => {
    expect(stem("rolls")).toBe(stem("rolling"));
    expect(stem("lenses")).toBe("lens");
    expect(stem("equations")).toBe(stem("equation"));
    expect(stem("mass")).toBe("mass");
    expect(stem("gas")).toBe("gas");
  });
  it("leaves non-ASCII tokens alone", () => {
    expect(stem("वेग")).toBe("वेग");
    expect(analyze("The velocity of rolling spheres")).toEqual(["velocity", "roll", "sphere"]);
  });
});

describe("alias expansion", () => {
  const m = buildAliasMatcher({ "velocity speed": ["वेग", "veg"], "heat thermodynamics": ["ऊष्मा", "ऊष्मा गतिकी"], "force": ["बल"] });
  it("maps Hindi terms (with suffixes) to English", () => {
    expect(expandAliases("वेग क्या है", m)).toEqual(["velocity speed"]);
    expect(expandAliases("वेगाचे सूत्र", m)).toEqual(["velocity speed"]); // Marathi suffix: prefix match
    expect(expandAliases("ऊष्मा गतिकी का नियम", m)).toContain("heat thermodynamics");
  });
  it("matches Roman aliases on whole tokens only", () => {
    expect(expandAliases("veg kya hai", m)).toEqual(["velocity speed"]);
    expect(expandAliases("vegetables", m)).toEqual([]);
  });
  it("is empty without a table", () => {
    expect(expandAliases("वेग", undefined)).toEqual([]);
  });
});

describe("isEnglishQuery", () => {
  it("detects scripts and Romanised Hindi", () => {
    expect(isEnglishQuery("What is Bernoulli's principle?")).toBe(true);
    expect(isEnglishQuery("वेग क्या है")).toBe(false);
    expect(isEnglishQuery("newton ka doosra niyam kya hai")).toBe(false);
    expect(isEnglishQuery("find the value of x in 2x + 3 = 9")).toBe(true);
  });
});

const notes: NoteLike[] = [
  { id: "n1", subject: "physics", unitId: "u-fluid", title: "Bernoulli's principle", aliases: ["fluid flow equation"], body: "Pressure falls where speed rises along a streamline.", keyFormulas: ["P + rho g h + rho v^2/2 = const"], level: "JEE-NEET" },
  { id: "n2", subject: "physics", unitId: "u-other", title: "Pitot tube", body: "A Bernoulli principle device that measures flow speed; it mentions Bernoulli once.", keyFormulas: [] },
  { id: "n3", subject: "mathematics", unitId: "u-calc", title: "Taylor series", aliases: ["Maclaurin"], body: "Polynomial approximation near a point.", keyFormulas: [] },
];

describe("field boosts, phrase boost and confidence", () => {
  const ix = buildIndex(notes, []);
  it("ranks a title or alias match above a body mention", () => {
    expect(searchEx(ix, "bernoulli", 2).hits[0]!.id).toBe("n1");
    expect(searchEx(ix, "maclaurin expansion", 1).hits[0]!.id).toBe("n3");
  });
  it("reports high confidence when the query is covered and low when words are unknown", () => {
    expect(searchEx(ix, "Bernoulli's principle", 3).confidence.level).toBe("high");
    const weak = searchEx(ix, "zorblax quantum bernoulli frobnicate", 3).confidence;
    expect(["low", "medium"]).toContain(weak.level);
    expect(weak.coverage).toBeLessThan(0.7);
  });
  it("returns none for an unrelated query", () => {
    const r = searchEx(ix, "cricket score today", 3);
    expect(r.hits).toEqual([]);
    expect(r.confidence.level).toBe("none");
  });
  it("round-trips through the serialised form", () => {
    const back = deserializeIndex(JSON.parse(JSON.stringify(serializeIndex(ix))));
    expect(back).not.toBeNull();
    expect(searchEx(back!, "bernoulli", 2).hits.map((h) => h.id)).toEqual(searchEx(ix, "bernoulli", 2).hits.map((h) => h.id));
    expect(deserializeIndex({ v: 2 })).toBeNull();
  });
  it("puts formulas before the prose in a note snippet", () => {
    const t = searchEx(ix, "bernoulli", 1).hits[0]!.text;
    expect(t.startsWith("Key formulas:")).toBe(true);
  });
});

describe("content files shipped with the app", () => {
  const dir = path.join(process.cwd(), "content");
  it("notes-*.json are valid, unique and complete", async () => {
    const all = await loadNotes(dir);
    const ids = new Set<string>();
    let fresh = 0;
    for (const n of all) {
      expect(ids.has(n.id), `duplicate id ${n.id}`).toBe(false);
      ids.add(n.id);
      expect(n.title).toBeTruthy();
      expect((n.body ?? "").length).toBeGreaterThan(200);
      if (n.id.startsWith("n-")) {
        fresh++;
        expect(["school", "JEE-NEET", "UG"]).toContain(n.level);
        expect((n as NoteLike & { source?: string }).source).toBe("original");
        expect((n.aliases ?? []).length).toBeGreaterThan(0);
        expect(n.body).not.toMatch(/<<|>>/);
      }
    }
    expect(fresh).toBeGreaterThanOrEqual(150);
  });
  it("prebuilt content/index.json is up to date (run: npm run kb:build)", async () => {
    const [notes2, qs] = await Promise.all([loadNotes(dir), loadQuestions(dir)]);
    const fresh = buildIndex(notes2, qs);
    const pre = deserializeIndex(JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8")));
    expect(pre).not.toBeNull();
    expect(pre!.docs.map((d) => d.snippet.id)).toEqual(fresh.docs.map((d) => d.snippet.id));
    expect(pre!.postings.size).toBe(fresh.postings.size);
  });
  it("a Hindi query finds the English note through aliases.json", async () => {
    const table = JSON.parse(readFileSync(path.join(dir, "aliases.json"), "utf8")) as { aliases: Record<string, string[]> };
    const pre = deserializeIndex(JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8")))!;
    const q = "ऊष्मा और ताप में अंतर";
    const withAlias = q + " " + expandAliases(q, buildAliasMatcher(table.aliases)).join(" ");
    const titles = searchEx(pre, withAlias, 4).hits.map((h) => h.title.toLowerCase()).join(" | ");
    expect(titles).toMatch(/heat|thermo|temperature/);
  });
});

describe("query rewrite", () => {
  const env = { REASONING_API_BASE: "https://x.test/v1", REASONING_API_KEY: "k", REASONING_MODEL: "gpt-oss-120b" };
  beforeEach(() => resetRewriteCache());
  it("cleans model output to plain keywords", () => {
    expect(cleanKeywords("<think>hmm</think> Velocity, speed; difference!")).toBe("Velocity speed difference");
  });
  it("skips English and missing config without calling the network", async () => {
    const f = vi.fn();
    expect((await rewriteQuery("what is velocity", { env, fetchImpl: f as never })).skipped).toBe(true);
    expect((await rewriteQuery("वेग क्या है", { env: {}, fetchImpl: f as never })).skipped).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
  it("calls once for a Hindi query and then serves it from cache", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "velocity speed difference" } }], usage: { total_tokens: 90 } }), { status: 200 }));
    const a = await rewriteQuery("वेग और चाल में अंतर", { env, fetchImpl: f as never });
    const b = await rewriteQuery("वेग और चाल में अंतर", { env, fetchImpl: f as never });
    expect(a.keywords).toBe("velocity speed difference");
    expect(a.tokens).toBe(90);
    expect(b.cached).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("falls back to empty on errors", async () => {
    const f = vi.fn(async () => new Response("no", { status: 429 }));
    expect((await rewriteQuery("वेग क्या है", { env, fetchImpl: f as never })).keywords).toBe("");
    const g = vi.fn(async () => {
      throw new Error("boom");
    });
    expect((await rewriteQuery("बल क्या है", { env, fetchImpl: g as never })).keywords).toBe("");
  });
});

describe("answer guardrails in the prompts", () => {
  const req = { messages: [{ role: "user" as const, content: "hi" }], language: "en-IN" as const };
  it("text prompt forbids invented references and asks for abstention and clarification", () => {
    const s = buildMessages(req)[0]!.content;
    expect(s).toMatch(/never state a chapter number or page number from memory/i);
    expect(s).toMatch(/Never invent constants, data, dates, paper names/);
    expect(s).toMatch(/false premise/);
    expect(s).toMatch(/I am not sure/);
    expect(s).toMatch(/ONE short clarifying question/);
  });
  it("voice prompt carries the same guardrails", () => {
    const s = buildMessages({ ...req, mode: "voice" })[0]!.content;
    expect(s).toMatch(/NCERT chapter and page numbers/);
    expect(s).toMatch(/false premise/);
    expect(s).toMatch(/clarifying question/);
  });
  it("adds a caution only for weak retrieval", () => {
    const ctx = [{ id: "a", kind: "concept" as const, title: "t", text: "x" }];
    expect(buildMessages(req, ctx, { retrievalConfidence: "high" })[0]!.content).not.toMatch(/matched this question only weakly/);
    expect(buildMessages(req, ctx, { retrievalConfidence: "low" })[0]!.content).toMatch(/only weakly/);
    expect(buildMessages(req, [], { retrievalConfidence: "none" })[0]!.content).toMatch(/No reference note matched/);
  });
});
