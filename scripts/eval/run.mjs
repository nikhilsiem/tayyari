// Hard-question evaluation harness: run problems through candidate model tiers, score the final
// answers automatically and record accuracy, tokens, latency and INR cost per problem.
//
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
//     node --no-warnings --env-file=.env scripts/eval/run.mjs [options]
//
//   --data <file>        problems (default scripts/eval/data/jeebench-sample.json)
//   --tiers a,b,c        tier ids (default: all; see TIERS below)
//   --limit N            first N problems after stratified ordering
//   --ids id1,id2        only these problem ids
//   --samples K          samples per (problem, tier); default 1. Extra samples use temperature 0.7
//   --concurrency N      parallel requests (default 6)
//   --name <label>       run label; raw rows go to scripts/eval/results/raw-<label>.jsonl (resumable)
//   --max-calls N        stop before exceeding N API calls in this process (default 450)
//   --max-inr X          stop once the spend of this process exceeds X rupees (default 800)
//   --estimate           print a token/cost estimate and exit without calling the API
//   --report             do not call the API: rebuild results-<label>.json/.md from raw-<label>.jsonl
//
// Scoring uses lib/server/verify.ts (the same parser the production verifier uses). The API key is
// read from SARVAM_API_KEY and is never printed or written anywhere.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkArithmetic, extractAnswer, matchesGold, solverMessages, stripThinking, verify } from "../../lib/server/verify.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const RESULTS = path.join(here, "results");

/**
 * Price table, INR per million tokens {in, out}. These came from search snippets of Sarvam's pricing
 * pages (see docs/ROUTER.md) and the Token Factory API does not return prices, so they are UNVERIFIED.
 * Sarvam bills in rupees; update scripts/eval/prices.json after checking the dashboard and the
 * report is regenerated with --report.
 */
const DEFAULT_PRICES = {
  "sarvam-105b-conversations": { in: 15, out: 60 },
  "sarvam-105b": { in: 15, out: 60 },
  "glm5.3-flash": { in: 13.5, out: 45 },
  "deepseekv4.1-flash-1017": { in: 25, out: 105 },
  "glm5.3": { in: 126, out: 390 },
};
const pricesFile = path.join(here, "prices.json");
const PRICES = existsSync(pricesFile) ? { ...DEFAULT_PRICES, ...JSON.parse(readFileSync(pricesFile, "utf8")) } : DEFAULT_PRICES;

const V1 = "https://api.sarvam.ai/v1/chat/completions"; // api-subscription-key header
const V2 = "https://api.sarvam.ai/v2/chat/completions"; // Authorization: Bearer
export const TIERS = {
  fast: { model: "sarvam-105b-conversations", url: V1, auth: "sub", extra: {}, maxTokens: 4096 },
  "105b-low": { model: "sarvam-105b", url: V1, auth: "sub", extra: { reasoning_effort: "low" }, maxTokens: 16000 },
  "105b-med": { model: "sarvam-105b", url: V1, auth: "sub", extra: { reasoning_effort: "medium" }, maxTokens: 16000 },
  "glm-flash": { model: "glm5.3-flash", url: V2, auth: "bearer", extra: {}, maxTokens: 16000 },
  "ds-flash": { model: "deepseekv4.1-flash-1017", url: V2, auth: "bearer", extra: {}, maxTokens: 16000 },
  glm: { model: "glm5.3", url: V2, auth: "bearer", extra: {}, maxTokens: 16000 },
};

export function buildPrompt(p) {
  return solverMessages(p.question, p.type); // same prompt the router's cross-check solves use
}

function arg(name, dflt) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return dflt;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
}

function cost(tier, usage) {
  const pr = PRICES[TIERS[tier].model];
  return ((usage.prompt_tokens ?? 0) * pr.in + (usage.completion_tokens ?? 0) * pr.out) / 1e6;
}

async function callTier(tier, p, sample, key) {
  const t = TIERS[tier];
  const headers = { "Content-Type": "application/json", ...(t.auth === "sub" ? { "api-subscription-key": key } : { Authorization: `Bearer ${key}` }) };
  const body = { model: t.model, messages: buildPrompt(p), max_tokens: t.maxTokens, temperature: sample === 0 ? 0.3 : 0.7, ...t.extra };
  const started = Date.now();
  let lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(t.url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(420_000) });
      const text = await res.text();
      if (res.status === 429 || res.status >= 500) {
        lastErr = `http ${res.status}`;
        await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) return { error: `http ${res.status} ${text.slice(0, 200)}`, latencyS: (Date.now() - started) / 1000 };
      const json = JSON.parse(text);
      const choice = json.choices?.[0] ?? {};
      const msg = choice.message ?? {};
      const usage = json.usage ?? {};
      return {
        content: typeof msg.content === "string" ? msg.content : "",
        hadReasoning: !!(msg.reasoning_content || msg.reasoning),
        finish: choice.finish_reason ?? null,
        usage: {
          prompt_tokens: usage.prompt_tokens ?? 0,
          completion_tokens: usage.completion_tokens ?? 0,
          reasoning_tokens: usage.completion_tokens_details?.reasoning_tokens ?? null,
        },
        latencyS: (Date.now() - started) / 1000,
      };
    } catch (e) {
      lastErr = String(e?.message ?? e).slice(0, 120);
    }
  }
  return { error: lastErr, latencyS: (Date.now() - started) / 1000 };
}

function scoreRow(row, p) {
  const text = stripThinking(row.content ?? "");
  const kind = p.type.startsWith("mcq") ? "option" : "numeric";
  const ans = extractAnswer(text, kind);
  const ar = checkArithmetic(text);
  return {
    answer: ans?.value ?? null,
    correct: matchesGold(ans, p.gold, p.type),
    // empty text or a cut-off generation is a failure, but it is recorded as such
    emptyOrTruncated: !text || row.finish === "length",
    arithmeticChecked: ar.checked,
    arithmeticErrors: ar.wrong,
  };
}

const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const pct = (x) => `${(100 * x).toFixed(0)}%`;

export function summarise(rows, problems, label) {
  const byId = new Map(problems.map((p) => [p.id, p]));
  const tiers = [...new Set(rows.map((r) => r.tier))];
  const out = { label, generatedAt: new Date().toISOString(), prices: PRICES, tiers: {}, perProblem: {} };
  for (const tier of tiers) {
    const first = rows.filter((r) => r.tier === tier && r.sample === 0 && byId.has(r.id));
    const scored = first.map((r) => ({ r, s: scoreRow(r, byId.get(r.id)) }));
    const ok = scored.filter((x) => !x.r.error);
    const acc = (f) => {
      const g = ok.filter(({ r }) => f(byId.get(r.id)));
      return g.length ? g.filter((x) => x.s.correct).length / g.length : null;
    };
    out.tiers[tier] = {
      model: TIERS[tier]?.model,
      n: first.length,
      errors: first.length - ok.length,
      accuracy: round(ok.filter((x) => x.s.correct).length / Math.max(1, first.length)),
      byType: Object.fromEntries(["mcq_single", "mcq_multiple", "integer", "numeric"].map((t) => [t, round(acc((p) => p.type === t) ?? 0)])),
      bySubject: Object.fromEntries(["physics", "chemistry", "maths"].map((t) => [t, round(acc((p) => p.subject === t) ?? 0)])),
      emptyOrTruncated: ok.filter((x) => x.s.emptyOrTruncated).length,
      noParsableAnswer: ok.filter((x) => x.s.answer === null).length,
      meanCompletionTokens: Math.round(mean(ok.map((x) => x.r.usage.completion_tokens))),
      meanPromptTokens: Math.round(mean(ok.map((x) => x.r.usage.prompt_tokens))),
      meanLatencyS: round(mean(ok.map((x) => x.r.latencyS)), 1),
      p90LatencyS: round([...ok.map((x) => x.r.latencyS)].sort((a, b) => a - b)[Math.floor(ok.length * 0.9)] ?? 0, 1),
      meanInr: round(mean(ok.map((x) => cost(tier, x.r.usage))), 3),
      totalInr: round(ok.reduce((s, x) => s + cost(tier, x.r.usage), 0), 2),
    };
  }
  for (const r of rows) {
    if (!byId.has(r.id)) continue;
    const s = r.error ? null : scoreRow(r, byId.get(r.id));
    (out.perProblem[r.id] ??= {})[`${r.tier}#${r.sample}`] = r.error
      ? { error: r.error }
      : { answer: s.answer, correct: s.correct, tokens: r.usage.completion_tokens, latencyS: round(r.latencyS, 1), inr: round(cost(r.tier, r.usage), 4), finish: r.finish, ...(s.emptyOrTruncated ? { emptyOrTruncated: true } : {}) };
  }
  // Self-consistency, per tier that has >= 3 samples: majority vote over samples 0..2
  for (const tier of tiers) {
    const ids = [...new Set(rows.filter((r) => r.tier === tier && r.sample >= 2).map((r) => r.id))];
    if (!ids.length) continue;
    let correct = 0, agreedN = 0, agreedCorrect = 0, disagreeN = 0, disagreeCorrect = 0, single = 0, n = 0, inr = 0, lat = [];
    for (const id of ids) {
      const p = byId.get(id);
      const rs = [0, 1, 2].map((k) => rows.find((r) => r.tier === tier && r.id === id && r.sample === k));
      if (rs.some((r) => !r || r.error)) continue;
      const v = verify(rs.map((r) => r.content), { kind: p.type.startsWith("mcq") ? "option" : "numeric" });
      const ok = matchesGold(v.answer ? { kind: v.kind, value: v.answer, number: v.kind === "numeric" ? Number(v.answer) : undefined } : null, p.gold, p.type);
      n++;
      correct += ok;
      single += scoreRow(rs[0], p).correct;
      inr += rs.reduce((s, r) => s + cost(tier, r.usage), 0);
      lat.push(Math.max(...rs.map((r) => r.latencyS)));
      if (v.agreed) { agreedN++; agreedCorrect += ok; } else { disagreeN++; disagreeCorrect += ok; }
    }
    out.tiers[tier].selfConsistency = {
      n, accuracySC: round(correct / Math.max(1, n)), accuracySingleSameProblems: round(single / Math.max(1, n)),
      unanimousShare: round(agreedN / Math.max(1, n)), accuracyWhenUnanimous: round(agreedCorrect / Math.max(1, agreedN)),
      accuracyWhenNot: round(disagreeCorrect / Math.max(1, disagreeN)), meanInr3: round(inr / Math.max(1, n), 3), meanLatencyParallelS: round(mean(lat), 1),
    };
  }
  return out;
}

export function markdown(sum) {
  const L = [];
  L.push(`# Hard-question eval: ${sum.label}`, "", `Generated ${sum.generatedAt}. Prices in INR per 1M tokens (UNVERIFIED, from search snippets): ${Object.entries(sum.prices).map(([m, p]) => `${m} ${p.in}/${p.out}`).join(", ")}.`, "");
  L.push("| Tier | Model | n | Accuracy | single | multi | integer | numeric | Phys | Chem | Math | Out tok | s/problem (p90) | Rs/problem | Empty or cut |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const [tier, t] of Object.entries(sum.tiers)) {
    L.push(`| ${tier} | ${t.model} | ${t.n}${t.errors ? ` (${t.errors} err)` : ""} | **${pct(t.accuracy)}** | ${pct(t.byType.mcq_single)} | ${pct(t.byType.mcq_multiple)} | ${pct(t.byType.integer)} | ${pct(t.byType.numeric)} | ${pct(t.bySubject.physics)} | ${pct(t.bySubject.chemistry)} | ${pct(t.bySubject.maths)} | ${t.meanCompletionTokens} | ${t.meanLatencyS} (${t.p90LatencyS}) | ${t.meanInr.toFixed(2)} | ${t.emptyOrTruncated} |`);
  }
  const sc = Object.entries(sum.tiers).filter(([, t]) => t.selfConsistency);
  if (sc.length) {
    L.push("", "Self-consistency (3 samples, majority vote):", "", "| Tier | n | Acc, 1 sample | Acc, vote of 3 | Unanimous | Acc if unanimous | Acc if not | Rs/problem (3x) | s/problem (parallel) |", "|---|---|---|---|---|---|---|---|---|");
    for (const [tier, t] of sc) {
      const s = t.selfConsistency;
      L.push(`| ${tier} | ${s.n} | ${pct(s.accuracySingleSameProblems)} | **${pct(s.accuracySC)}** | ${pct(s.unanimousShare)} | ${pct(s.accuracyWhenUnanimous)} | ${pct(s.accuracyWhenNot)} | ${s.meanInr3.toFixed(2)} | ${s.meanLatencyParallelS} |`);
    }
  }
  return L.join("\n") + "\n";
}

async function main() {
  const dataFile = arg("data", path.join(here, "data", "jeebench-sample.json"));
  const all = JSON.parse(readFileSync(dataFile, "utf8")).problems;
  let problems = all;
  const ids = arg("ids", null);
  if (ids) problems = all.filter((p) => ids.split(",").includes(p.id));
  const limit = Number(arg("limit", 0));
  if (limit) {
    // round-robin over (subject, type) cells so a small --limit stays stratified
    const cells = new Map();
    for (const p of problems) (cells.get(`${p.subject}/${p.type}`) ?? cells.set(`${p.subject}/${p.type}`, []).get(`${p.subject}/${p.type}`)).push(p);
    const order = [];
    for (let i = 0; order.length < problems.length; i++) for (const c of cells.values()) if (c[i]) order.push(c[i]);
    problems = order.slice(0, limit);
  }
  const tierIds = String(arg("tiers", Object.keys(TIERS).join(","))).split(",");
  for (const t of tierIds) if (!TIERS[t]) throw new Error(`unknown tier ${t}`);
  const samples = Number(arg("samples", 1));
  const label = String(arg("name", "run"));
  const rawFile = path.join(RESULTS, `raw-${label}.jsonl`);
  mkdirSync(RESULTS, { recursive: true });
  const done = existsSync(rawFile) ? readFileSync(rawFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];

  if (arg("estimate", false)) {
    const inTok = mean(problems.map((p) => (p.question.length + 400) / 3.2));
    console.log(`problems ${problems.length}, tiers ${tierIds.length}, samples ${samples}: ${problems.length * tierIds.length * samples} calls; mean prompt ~${Math.round(inTok)} tokens`);
    const guess = { fast: 900, "105b-low": 6000, "105b-med": 10000, "glm-flash": 8000, "ds-flash": 8000, glm: 8000 };
    let tot = 0;
    for (const t of tierIds) {
      const pr = PRICES[TIERS[t].model];
      const c = problems.length * samples * (inTok * pr.in + (guess[t] ?? 8000) * pr.out) / 1e6;
      tot += c;
      console.log(`  ${t}: ~Rs ${c.toFixed(0)} at an assumed ${guess[t]} output tokens per call`);
    }
    console.log(`  total ~Rs ${tot.toFixed(0)} (an assumption, not a measurement)`);
    return;
  }

  const finish = () => {
    const rows = [...done];
    const sum = summarise(rows, all, label);
    writeFileSync(path.join(RESULTS, `results-${label}.json`), JSON.stringify(sum, null, 1) + "\n");
    writeFileSync(path.join(RESULTS, `results-${label}.md`), markdown(sum));
    return sum;
  };
  if (arg("report", false)) {
    console.log(markdown(finish()));
    return;
  }

  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set (use --env-file=.env)");
  // rows that failed (rate limit, no credits) are retried on resume
  const have = new Set(done.filter((r) => !r.error).map((r) => `${r.id}|${r.tier}|${r.sample}`));
  const jobs = [];
  for (const p of problems) for (const tier of tierIds) for (let s = 0; s < samples; s++) if (!have.has(`${p.id}|${tier}|${s}`)) jobs.push({ p, tier, s });
  // slow/expensive tiers first so a budget stop never leaves them unmeasured
  const maxCalls = Number(arg("max-calls", 450));
  const maxInr = Number(arg("max-inr", 800));
  const conc = Number(arg("concurrency", 6));
  let calls = 0, spent = 0, stop = false, idx = 0;
  console.log(`${jobs.length} calls to run (${done.length} already done), concurrency ${conc}`);
  const worker = async () => {
    for (;;) {
      if (stop || idx >= jobs.length) return;
      if (calls >= maxCalls || spent > maxInr) { stop = true; console.log(`budget stop: ${calls} calls, Rs ${spent.toFixed(1)}`); return; }
      const { p, tier, s } = jobs[idx++];
      calls++;
      const r = await callTier(tier, p, s, key);
      if (r.error?.startsWith("http 402")) {
        // Out of credits: stop at once and keep the row out of the results so a resume retries it.
        if (!stop) console.log("STOP: the API says no credits are available (http 402). Top up and re-run to resume.");
        stop = true;
        return;
      }
      const row = { id: p.id, tier, sample: s, ...r };
      if (!r.error) spent += cost(tier, r.usage);
      appendFileSync(rawFile, JSON.stringify(row) + "\n");
      done.push(row);
      const sc = r.error ? null : scoreRow(row, p);
      console.log(`${calls}/${jobs.length} ${tier} ${p.id} ${r.error ? `ERR ${r.error}` : `${sc.correct ? "ok " : "BAD"} ans=${sc.answer} gold=${p.gold} tok=${r.usage.completion_tokens} ${r.latencyS.toFixed(1)}s Rs${cost(tier, r.usage).toFixed(2)} fin=${r.finish}`} | total Rs ${spent.toFixed(1)}`);
    }
  };
  await Promise.all(Array.from({ length: conc }, worker));
  console.log(markdown(finish()));
  console.log(`done: ${calls} calls, Rs ${spent.toFixed(1)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
