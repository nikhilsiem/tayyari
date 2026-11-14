// Server-side loader for curriculum content (content/questions.json). Returns null when the file
// has not been produced yet. Normalises the on-disk shape ({ questions: [...] }, options as
// { key, text } objects, numeric answers, optional tolerance) into the shared Question type.
import { readdir, readFile } from "node:fs/promises";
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

async function readQuestions(file: string): Promise<RawQuestion[]> {
  try {
    const data = JSON.parse(await readFile(file, "utf8")) as unknown;
    const list = Array.isArray(data) ? data : (data as { questions?: unknown }).questions;
    return Array.isArray(list) ? (list as RawQuestion[]).filter((q) => q && q.question) : [];
  } catch {
    return [];
  }
}

/** Hand-written questions (questions.json) plus imported previous-year questions (questions-*.json). Null when there are none. */
export async function loadQuestions(): Promise<PracticeQuestion[] | null> {
  const dir = path.join(process.cwd(), "content");
  const own = await readQuestions(path.join(dir, "questions.json"));
  let extra: RawQuestion[] = [];
  try {
    for (const f of (await readdir(dir)).filter((f) => /^questions-.*\.json$/.test(f)).sort()) extra = extra.concat(await readQuestions(path.join(dir, f)));
  } catch {
    /* no folder */
  }
  const all = [...own, ...extra].map(normalise);
  return all.length ? all : null;
}

/**
 * A session's worth of questions: every hand-written question, plus a random `perBucket` of the imported ones for each
 * exam x subject, so the page payload stays small however large the imported bank grows. Reloading gives a new set.
 */
export function samplePractice(all: PracticeQuestion[], perBucket = 40, rand: () => number = Math.random): PracticeQuestion[] {
  const own = all.filter((q) => q.trust !== "community");
  const buckets = new Map<string, PracticeQuestion[]>();
  for (const q of all) if (q.trust === "community") buckets.set(`${q.exam?.[0]}/${q.subject}`, [...(buckets.get(`${q.exam?.[0]}/${q.subject}`) ?? []), q]);
  const picked: PracticeQuestion[] = [];
  for (const list of buckets.values()) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    picked.push(...a.slice(0, perBucket));
  }
  return [...own, ...picked];
}
