// Server-side loader for curriculum content (content/questions.json). Returns null when the file
// has not been produced yet. Normalises the on-disk shape ({ questions: [...] }, options as
// { key, text } objects, numeric answers, optional tolerance) into the shared Question type.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Question } from "@/lib/types";

export type PracticeQuestion = Question & { tolerance?: number };

type RawOption = string | { key?: string; text?: string };
type RawQuestion = Omit<Question, "options" | "answer"> & {
  options?: RawOption[];
  answer: string | number;
  tolerance?: number;
};

function normalise(q: RawQuestion): PracticeQuestion {
  const opts = q.options?.map((o) => (typeof o === "string" ? o : o.text ?? ""));
  let answer = String(q.answer);
  if (q.options && q.type === "mcq") {
    // Map an option key ("C") to its position letter, in case keys aren't A, B, C… in order.
    const i = q.options.findIndex((o) => typeof o !== "string" && o.key === answer);
    if (i >= 0) answer = String.fromCharCode(65 + i);
  }
  return { ...q, options: opts, answer, tolerance: typeof q.tolerance === "number" ? q.tolerance : undefined };
}

export async function loadQuestions(): Promise<PracticeQuestion[] | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), "content", "questions.json"), "utf8");
    const data = JSON.parse(raw) as unknown;
    const list = Array.isArray(data) ? data : (data as { questions?: unknown }).questions;
    return Array.isArray(list) ? (list as RawQuestion[]).filter((q) => q && q.question).map(normalise) : null;
  } catch {
    return null;
  }
}
