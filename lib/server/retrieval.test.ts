import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { Concept, Question } from "../types";
import { buildIndex, resetRetrievalCache, retrieve, search, tokenize } from "./retrieval";

const concepts: Concept[] = [
  { id: "c-newton2", subject: "physics", unitId: "p-laws-of-motion", title: "Newton's second law of motion", body: "Force equals rate of change of momentum, F = ma for constant mass.", keyFormulas: ["F = ma"] },
  { id: "c-mole", subject: "chemistry", unitId: "c-basic", title: "Mole concept", body: "One mole contains Avogadro number of particles, 6.022e23.", keyFormulas: ["n = m/M"] },
  { id: "c-photosynthesis", subject: "biology", unitId: "b-plant-phys", title: "Photosynthesis", body: "Plants convert light energy to chemical energy in chloroplasts.", keyFormulas: [] },
];
const questions: Question[] = [
  { id: "q1", exam: ["jee"], subject: "physics", unitId: "p-laws-of-motion", topic: "Newton's laws", difficulty: 1, type: "numerical", question: "A 2 kg block accelerates at 3 m/s^2. Find the net force.", answer: "6 N", solution: "F = ma = 6 N" },
];

describe("tokenize", () => {
  it("lowercases, drops stopwords and keeps Indic words", () => {
    expect(tokenize("What is the Mole concept?")).toEqual(["mole", "concept"]);
    expect(tokenize("न्यूटन का नियम")).toContain("न्यूटन");
  });
});

describe("BM25 search", () => {
  const idx = buildIndex(concepts, questions);
  it("ranks the relevant concept first", () => {
    const r = search(idx, "explain photosynthesis in plants", 2);
    expect(r[0]?.id).toBe("c-photosynthesis");
  });
  it("returns questions and concepts for a shared topic", () => {
    const r = search(idx, "newton second law force", 3);
    expect(r.map((s) => s.id)).toEqual(expect.arrayContaining(["c-newton2", "q1"]));
    expect(r[0]!.score).toBeGreaterThan(0);
  });
  it("returns nothing for an unrelated or empty query", () => {
    expect(search(idx, "cricket score", 3)).toEqual([]);
    expect(search(idx, "", 3)).toEqual([]);
  });
  it("respects k", () => {
    expect(search(idx, "newton force mole photosynthesis", 1)).toHaveLength(1);
  });
});

describe("retrieve() from files", () => {
  afterEach(() => {
    delete process.env.TAYYARI_CONTENT_DIR;
    resetRetrievalCache();
  });
  it("tolerates missing content files", async () => {
    process.env.TAYYARI_CONTENT_DIR = path.join(tmpdir(), "does-not-exist-tayyari");
    resetRetrievalCache();
    expect(await retrieve("mole concept", 3)).toEqual([]);
  });
  it("loads arrays or wrapped objects lazily", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tayyari-content-"));
    writeFileSync(path.join(dir, "concepts.json"), JSON.stringify({ concepts }));
    writeFileSync(path.join(dir, "questions.json"), JSON.stringify(questions));
    process.env.TAYYARI_CONTENT_DIR = dir;
    resetRetrievalCache();
    const r = await retrieve("avogadro mole", 2);
    expect(r[0]?.id).toBe("c-mole");
    expect(r[0]?.text).toContain("Key formulas");
  });
  it("tolerates malformed JSON", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tayyari-bad-"));
    writeFileSync(path.join(dir, "concepts.json"), "{not json");
    process.env.TAYYARI_CONTENT_DIR = dir;
    resetRetrievalCache();
    expect(await retrieve("anything", 2)).toEqual([]);
  });
});

describe("hybrid unit boost", () => {
  const cs: Concept[] = [
    { id: "c-rot", subject: "physics", unitId: "p-rotation", title: "Rolling motion", body: "A rolling body has translational and rotational kinetic energy.", keyFormulas: [] },
    { id: "c-other", subject: "physics", unitId: "p-optics", title: "Incline mirror", body: "Incline of a plane mirror turns a ray.", keyFormulas: [] },
  ];
  const qs: Question[] = [
    { id: "q-roll", exam: ["jee"], subject: "physics", unitId: "p-rotation", topic: "Rolling", difficulty: 2, type: "numerical", question: "A sphere rolls down an incline of height 1.4 m. Find its speed.", answer: "3.2", solution: "mgh = 7/10 m v^2" },
    { id: "q-roll2", exam: ["jee"], subject: "physics", unitId: "p-rotation", topic: "Rolling", difficulty: 2, type: "numerical", question: "A cylinder rolls down an incline. Find its acceleration.", answer: "g sin/1.5", solution: "a = g sin(theta) / 1.5" },
  ];
  it("pulls the concept note of the best hit's unit above a lexically closer note from another unit", () => {
    const idx = buildIndex(cs, qs);
    // "incline" appears in both concepts; the unit of the top question hits decides which wins.
    const r = search(idx, "sphere rolling down an incline find speed", 3);
    const ids = r.map((s) => s.id);
    expect(ids.indexOf("c-rot")).toBeGreaterThanOrEqual(0);
    if (ids.includes("c-other")) expect(ids.indexOf("c-rot")).toBeLessThan(ids.indexOf("c-other"));
  });
  it("keeps one concept note in the results when only questions would otherwise fill them", () => {
    const idx = buildIndex(cs, qs);
    // "rolls" matches no word of the note (no stemming), but the note shares the unit of the matched questions.
    const r = search(idx, "rolls incline find", 2);
    expect(r.some((s) => s.id === "c-rot")).toBe(true);
    expect(r).toHaveLength(2);
  });
  it("does not add notes that did not match at all", () => {
    const idx = buildIndex(cs, qs);
    expect(search(idx, "photosynthesis chlorophyll", 3)).toEqual([]);
  });
});
