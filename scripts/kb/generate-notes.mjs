#!/usr/bin/env node
// Grows the knowledge base cheaply: topic list in, concept notes out (same JSON as content/notes-*.json).
//
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
//   node --no-warnings --env-file=.env scripts/kb/generate-notes.mjs --topics scripts/kb/topics.sample.txt \
//        --out content/notes-gen-1.json --max-tokens 30000 [--verify-model MODEL] [--pause-ms 4000] [--limit 3] [--dry-run]
//
// Topic file: one topic per line, "subject | level | title | optional hint" (# comments allowed). level: school, JEE-NEET, UG.
// Pipeline per topic: (1) generate with REASONING_MODEL, (2) structural validation, (3) a VERIFIER pass by a second
// sample (or --verify-model, e.g. a different/larger model) that re-derives the worked example and returns ok / fix /
// reject, (4) accepted notes are appended to --out (written after EVERY topic, so a crash loses nothing).
// RESUMABLE: topics whose id is already in --out or in <out>.rejects.json are skipped. HARD CAP: the run stops before a
// call if tokens used so far (reported by the API) reach --max-tokens, or rupees reach --max-inr.
// Notes carry source "original-llm" and review "llm-verified": they are LLM-drafted and need expert spot checks before
// being shown to students as authoritative. Do not feed copyrighted text into the prompts.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Reference prices in USD per 1M tokens (check the provider's current price list; free tiers cost 0). */
export const DEFAULT_PRICE = { inUsdPerM: 0.15, outUsdPerM: 0.75, usdInr: 88 };

export function parseTopicLines(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [subject, level, title, hint] = line.split("|").map((s) => s.trim());
    if (!subject || !level || !title) throw new Error(`bad topic line: ${line}`);
    if (!["school", "JEE-NEET", "UG"].includes(level)) throw new Error(`bad level "${level}" in: ${line}`);
    out.push({ subject, level, title, hint: hint || "" });
  }
  return out;
}

export function topicId(t) {
  const slug = t.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `g-${t.subject.slice(0, 3)}-${slug}`;
}

export function costInr(usage, price = DEFAULT_PRICE) {
  return ((usage.prompt * price.inUsdPerM + usage.completion * price.outUsdPerM) / 1e6) * price.usdInr;
}

/** Extract the first JSON object from a model reply (tolerates code fences and surrounding prose). */
export function parseJsonLoose(reply) {
  const s = String(reply).replace(/<think>[\s\S]*?<\/think>/g, "");
  const i = s.indexOf("{");
  if (i < 0) return null;
  for (let j = s.lastIndexOf("}"); j > i; j = s.lastIndexOf("}", j - 1)) {
    try {
      return JSON.parse(s.slice(i, j + 1));
    } catch {
      /* try a shorter slice */
    }
  }
  return null;
}

/** Structural checks only (the verifier model checks the science). Returns a list of problems. */
export function validateNote(n) {
  const p = [];
  if (!n || typeof n !== "object") return ["not an object"];
  if (typeof n.title !== "string" || n.title.length < 3) p.push("title");
  if (!Array.isArray(n.aliases) || n.aliases.length < 1 || n.aliases.some((a) => typeof a !== "string")) p.push("aliases");
  if (!Array.isArray(n.keyFormulas) || n.keyFormulas.length < 1) p.push("keyFormulas");
  const body = typeof n.body === "string" ? n.body : "";
  const words = (body + " " + (Array.isArray(n.keyFormulas) ? n.keyFormulas.join(" ") : "")).split(/\s+/).filter(Boolean).length;
  if (words < 120 || words > 250) p.push(`words=${words} (want 120-250)`);
  if (!/example:/i.test(body)) p.push("no worked example");
  if (!/misconception/i.test(body)) p.push("no misconception line");
  return p;
}

export const GEN_SYSTEM = `You write original concept notes for an Indian tutoring app (Class 9 to undergraduate). Write in your own words; never copy textbooks, papers or coaching material. Reply with ONE JSON object only, no prose, with keys:
"title" (string), "aliases" (array of 3 to 6 strings: English synonyms plus the Hindi term in Devanagari when natural), "keyFormulas" (array of 2 to 5 LaTeX strings using $...$), "body" (string).
"body" is 100 to 190 words: the key idea and when it applies, then a line starting "Common misconception:" with one real student error, then a line starting "Example:" with ONE short worked numeric example whose arithmetic you have double-checked. Use LaTeX with $...$ for maths. State only facts you are sure of; do not invent constants, data or references.`;

export const VERIFY_SYSTEM = `You are a strict subject-matter reviewer. You get a concept note (JSON). Independently recompute the worked example and check every formula and claim. Reply with ONE JSON object only: {"verdict":"ok"|"fix"|"reject","issues":["..."],"note":{...corrected note with the same keys, only when verdict is "fix"}}. Use "ok" only if you are confident everything is correct. Use "fix" for small errors (give the corrected full note). Use "reject" if the note is fundamentally wrong or you cannot verify it.`;

function pause(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function chat({ base, key, model, system, user, maxTokens }) {
  const res = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_tokens: maxTokens,
      temperature: 0.3,
      ...(/gpt-oss/i.test(model) ? { reasoning_effort: "low" } : {}),
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return {
    text: data.choices?.[0]?.message?.content ?? "",
    prompt: data.usage?.prompt_tokens ?? 0,
    completion: data.usage?.completion_tokens ?? 0,
  };
}

function loadJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

export async function main() {
  const topicsFile = arg("topics");
  const outFile = arg("out", "content/notes-gen-1.json");
  const maxTokens = Number(arg("max-tokens", "30000"));
  const maxInr = Number(arg("max-inr", "50"));
  const limit = Number(arg("limit", "1000000"));
  const pauseMs = Number(arg("pause-ms", "4000"));
  const dry = process.argv.includes("--dry-run");
  if (!topicsFile) throw new Error("--topics FILE is required");
  const env = process.env;
  const base = env.REASONING_API_BASE;
  const key = env.REASONING_API_KEY;
  const genModel = env.REASONING_MODEL;
  const verModel = arg("verify-model", env.REASONING_VERIFY_MODEL || genModel);
  if (!dry && (!base || !key || !genModel)) throw new Error("set REASONING_API_BASE, REASONING_API_KEY, REASONING_MODEL");
  const price = {
    inUsdPerM: Number(arg("price-in", DEFAULT_PRICE.inUsdPerM)),
    outUsdPerM: Number(arg("price-out", DEFAULT_PRICE.outUsdPerM)),
    usdInr: Number(arg("usd-inr", DEFAULT_PRICE.usdInr)),
  };
  const topics = parseTopicLines(readFileSync(topicsFile, "utf8"));
  const out = loadJson(outFile, { version: new Date().toISOString().slice(0, 10), license: "Original content drafted by an LLM from topic titles only; verified by a second LLM pass; needs expert review.", count: 0, concepts: [] });
  const rejFile = outFile.replace(/\.json$/, "") + ".rejects.json";
  const rejects = loadJson(rejFile, []);
  const done = new Set([...out.concepts.map((c) => c.id), ...rejects.map((r) => r.id)]);
  const used = { prompt: 0, completion: 0 };
  let accepted = 0;
  let attempted = 0;
  const capped = () => used.prompt + used.completion >= maxTokens || costInr(used, price) >= maxInr;
  for (const t of topics) {
    const id = topicId(t);
    if (done.has(id)) continue;
    if (attempted >= limit) break;
    if (capped()) {
      console.log(`STOP: cap reached (${used.prompt + used.completion} tokens, Rs ${costInr(used, price).toFixed(2)})`);
      break;
    }
    attempted++;
    if (dry) {
      console.log(`[dry-run] would write: ${id}`);
      continue;
    }
    try {
      const g = await chat({ base, key, model: genModel, system: GEN_SYSTEM, maxTokens: 1800, user: `Subject: ${t.subject}\nLevel: ${t.level}\nTopic: ${t.title}${t.hint ? `\nFocus: ${t.hint}` : ""}` });
      used.prompt += g.prompt;
      used.completion += g.completion;
      const note = parseJsonLoose(g.text);
      const problems = validateNote(note);
      if (problems.length) {
        rejects.push({ id, stage: "validate", problems });
        console.log(`reject ${id}: ${problems.join(", ")}`);
        writeFileSync(rejFile, JSON.stringify(rejects, null, 1));
        await pause(pauseMs);
        continue;
      }
      if (capped()) {
        console.log("STOP before verify: cap reached");
        break;
      }
      await pause(pauseMs);
      const v = await chat({ base, key, model: verModel, system: VERIFY_SYSTEM, maxTokens: 2200, user: JSON.stringify(note) });
      used.prompt += v.prompt;
      used.completion += v.completion;
      const verdict = parseJsonLoose(v.text);
      let final = null;
      if (verdict?.verdict === "ok") final = note;
      else if (verdict?.verdict === "fix" && verdict.note && validateNote(verdict.note).length === 0) final = verdict.note;
      if (!final) {
        rejects.push({ id, stage: "verify", verdict: verdict?.verdict ?? "unparsable", issues: verdict?.issues ?? [] });
        console.log(`reject ${id}: verifier said ${verdict?.verdict ?? "unparsable"}`);
        writeFileSync(rejFile, JSON.stringify(rejects, null, 1));
      } else {
        out.concepts.push({
          id,
          subject: t.subject,
          unitId: `kb-gen-${t.subject}`,
          level: t.level,
          title: final.title,
          aliases: final.aliases,
          keyFormulas: final.keyFormulas,
          body: final.body,
          source: "original-llm",
          review: verdict.verdict === "fix" ? "llm-verified-after-fix" : "llm-verified",
          topic: t.title.toLowerCase(),
          wordCount: final.body.split(/\s+/).length,
        });
        out.count = out.concepts.length;
        writeFileSync(outFile, JSON.stringify(out, null, 1));
        accepted++;
        console.log(`ok     ${id} (${verdict.verdict})`);
      }
    } catch (e) {
      console.log(`error  ${id}: ${e.message} (will retry on the next run)`);
    }
    await pause(pauseMs);
  }
  const total = used.prompt + used.completion;
  const inr = costInr(used, price);
  console.log(`\nattempted ${attempted}, accepted ${accepted}, tokens ${total} (prompt ${used.prompt}, completion ${used.completion})`);
  console.log(`cost at reference prices (in $${price.inUsdPerM}/M, out $${price.outUsdPerM}/M, $1=Rs${price.usdInr}): Rs ${inr.toFixed(3)} total, ${accepted ? "Rs " + (inr / accepted).toFixed(3) + " per accepted note, " + Math.round(total / accepted) + " tokens per accepted note" : "n/a"}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
