// LLM query rewriting for retrieval: turns a non-English (or Romanised-Hindi) student question into a few
// English search keywords, so a Hindi or Tamil question can find an English note. One short, cheap call on the
// existing REASONING_* provider; cached in memory; skipped for English; never throws (falls back to "").
import { isEnglishQuery } from "./kb-index";

const CACHE_MAX = 300;
const cache = new Map<string, string>();

export const REWRITE_SYSTEM =
  "You convert a student's science or maths question (any Indian language, or Hindi in Roman letters) into 4 to 8 English search keywords for a notes database: subject terms, concept and law names, formula names. Output only the keywords separated by spaces. No sentences, no numbers from the question, no punctuation.";

export function rewriteEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return !!(env.REASONING_API_BASE && env.REASONING_API_KEY && env.REASONING_MODEL) && env.QUERY_REWRITE !== "0";
}

/** Keep only plain keyword text from the model reply. */
export function cleanKeywords(reply: string): string {
  return reply
    .replace(/<think>[\s\S]*?<\/think>/g, " ")
    .replace(/[^A-Za-z0-9\s\-']/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 12)
    .join(" ");
}

export function resetRewriteCache(): void {
  cache.clear();
}

export interface RewriteResult {
  keywords: string;
  cached: boolean;
  skipped: boolean;
  /** Tokens the call used, when the provider reported them (for cost tracking). */
  tokens?: number;
}

export async function rewriteQuery(
  query: string,
  opts: { timeoutMs?: number; env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
): Promise<RewriteResult> {
  const env = opts.env ?? process.env;
  const q = query.trim().slice(0, 400);
  if (!q || isEnglishQuery(q) || !rewriteEnabled(env)) return { keywords: "", cached: false, skipped: true };
  const hit = cache.get(q);
  if (hit !== undefined) {
    cache.delete(q);
    cache.set(q, hit); // refresh LRU position
    return { keywords: hit, cached: true, skipped: false };
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 3000);
  try {
    const base = env.REASONING_API_BASE!.replace(/\/+$/, "");
    const model = env.REASONING_REWRITE_MODEL || env.REASONING_MODEL!;
    const res = await (opts.fetchImpl ?? fetch)(`${base}/chat/completions`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${env.REASONING_API_KEY}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: REWRITE_SYSTEM },
          { role: "user", content: q },
        ],
        max_tokens: 200,
        temperature: 0,
        ...(/gpt-oss/i.test(model) ? { reasoning_effort: "low" } : {}),
      }),
    });
    if (!res.ok) return { keywords: "", cached: false, skipped: false };
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
    const keywords = cleanKeywords(data.choices?.[0]?.message?.content ?? "");
    if (keywords) {
      cache.set(q, keywords);
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
    }
    return { keywords, cached: false, skipped: false, tokens: data.usage?.total_tokens };
  } catch {
    return { keywords: "", cached: false, skipped: false };
  } finally {
    clearTimeout(timer);
  }
}
