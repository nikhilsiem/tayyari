// Step 4: Groq gpt-oss-120b vs gpt-oss-20b in voice mode: time to first token (any delta, incl. reasoning), to first
// CONTENT token and to the first full sentence. Messages come from lib/prompts.ts buildMessages (mode "voice"), dumped by a
// throwaway vitest into out/voice-messages.json. Paced for Groq's ~8k tokens/min: ~1.2k prompt tokens per call.
// Usage: llm-bench.mjs [rounds=1] ; ~12 calls/round, ~20k tokens.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GROQ_BASE, GROQ_KEY, OUT, now, sleep, median } from "./common.mjs";

const MODELS = (process.env.BENCH_MODELS ?? "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");
const cases = JSON.parse(readFileSync(join(OUT, "voice-messages.json"), "utf8"));
const rounds = Number(process.argv[2] ?? 1);
const effort = process.env.REASONING_EFFORT || "low";

function firstSentence(text) {
  const m = /^[\s\S]{6,}?[.?!।](\s|$)/.exec(text);
  return m && /[.?!।]\s/.test(text.slice(m[0].length - 2)) || (m && m[0].length < text.length) ? m[0].trim() : null;
}

async function run(model, messages) {
  const t0 = now();
  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${GROQ_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, stream: true, max_tokens: 2000, reasoning_effort: effort, stream_options: { include_usage: true } }),
  });
  if (!res.ok) return { err: res.status + " " + (await res.text()).slice(0, 120) };
  const dec = new TextDecoder();
  let buf = "", text = "", firstAny = NaN, firstContent = NaN, firstSent = NaN, sentence = "", usage = null;
  for await (const part of res.body) {
    buf += dec.decode(part, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
      let j; try { j = JSON.parse(line.slice(5)); } catch { continue; }
      if (j.usage) usage = j.usage;
      const d = j.choices?.[0]?.delta;
      if (!d) continue;
      if ((d.content || d.reasoning || d.reasoning_content) && !Number.isFinite(firstAny)) firstAny = now() - t0;
      if (d.content) {
        if (!Number.isFinite(firstContent)) firstContent = now() - t0;
        text += d.content;
        if (!Number.isFinite(firstSent)) { const s = firstSentence(text); if (s) { firstSent = now() - t0; sentence = s; } }
      }
    }
  }
  return { firstAny, firstContent, firstSent, total: now() - t0, sentence, words: sentence.split(/\s+/).filter(Boolean).length, tokens: usage?.total_tokens ?? 0, completion: usage?.completion_tokens ?? 0 };
}

const rows = [];
for (let r = 0; r < rounds; r++)
  for (const c of cases)
    for (const model of MODELS) {
      const out = await run(model, c.messages);
      rows.push({ model, id: c.id, ...out });
      console.log(model.padEnd(20), c.id.padEnd(8), out.err ?? `first-any ${Math.round(out.firstAny)}  content ${Math.round(out.firstContent)}  sentence ${Math.round(out.firstSent)}  total ${Math.round(out.total)} ms  ${out.words}w  tok ${out.tokens}  | ${out.sentence}`);
      await sleep(out.err ? 20000 : 14000);
    }
writeFileSync(join(OUT, "llm-bench.json"), JSON.stringify(rows, null, 1));
console.log("\nmodel | median first token | median first content | median first sentence | median first-sentence words | tokens");
for (const model of MODELS) {
  const v = rows.filter((x) => x.model === model && !x.err);
  console.log(model, "|", Math.round(median(v.map((x) => x.firstAny))), "|", Math.round(median(v.map((x) => x.firstContent))), "|", Math.round(median(v.map((x) => x.firstSent))), "|", median(v.map((x) => x.words)), "|", v.reduce((a, x) => a + x.tokens, 0));
}
