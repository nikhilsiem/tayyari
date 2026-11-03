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
