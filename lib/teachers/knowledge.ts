// Knowledge module: search(teacher, query). Vigya answers from the shipped curriculum index; every other
// teacher answers from their own uploaded notes. The chat route does not know which.
import { retrieveEx } from "@/lib/server/retrieval";
import { searchNotes } from "./store";
import type { KnowledgeSnippet, Teacher } from "./types";

export interface Found {
  snippets: KnowledgeSnippet[];
  confidence: "high" | "medium" | "low" | "none";
}

export async function searchKnowledge(teacher: Teacher, query: string, opts: { k?: number; voice?: boolean } = {}): Promise<Found> {
  const k = opts.k ?? 4;
  if (teacher.builtIn) {
    const r = await retrieveEx(query, { k, rewrite: true, rewriteTimeoutMs: opts.voice ? 1200 : 3000 });
    return { snippets: r.snippets, confidence: r.confidence.level };
  }
  let snippets: KnowledgeSnippet[] = [];
  try {
    snippets = await searchNotes(teacher.id, query, k);
  } catch {
    snippets = [];
  }
  if (!snippets.length) return { snippets, confidence: "none" };
  const top = snippets[0]!.score ?? 0;
  return { snippets, confidence: top >= 0.5 ? "high" : top >= 0.25 ? "medium" : "low" };
}
