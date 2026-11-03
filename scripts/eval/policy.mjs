// Offline cascade-policy simulation over a finished eval run (no API calls).
//   node --no-warnings scripts/eval/policy.mjs [label=main]
// For every (first tier F, checker tier C, escalation tier E) it replays the cascade of
// lib/server/router.ts on the recorded single-sample answers: F answers; C cross-checks; verify() decides;
// E answers only when the check fails. Reports accuracy, silent errors (checked but wrong), escalation rate,
// INR and seconds per hard question, and the monthly cost for a student asking 300 questions with 20% hard.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIDENCE, answersMatch, extractAnswer, matchesGold, stripThinking, verify } from "../../lib/server/verify.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const label = process.argv[2] ?? "main";
const problems = JSON.parse(readFileSync(path.join(here, "data", "jeebench-sample.json"), "utf8")).problems;
const rows = readFileSync(path.join(here, "results", `raw-${label}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const prices = JSON.parse(readFileSync(path.join(here, "results", `results-${label}.json`), "utf8")).prices;
const MODEL = { fast: "sarvam-105b-conversations", "105b-low": "sarvam-105b", "105b-med": "sarvam-105b", "glm-flash": "glm5.3-flash", "ds-flash": "deepseekv4.1-flash-1017", glm: "glm5.3" };
const TUTOR_EXTRA_INPUT = 1700; // system prompt + retrieved notes the streamed tutor tier carries (the eval prompt is ~300 tokens)
const EASY_INR = (1500 * 15 + 1000 * 60) / 1e6; // fast tier, 1.5k in / 1k out per ordinary doubt (assumption from the research notes)

const R = new Map();
for (const r of rows) if (r.sample === 0 && !r.error) R.set(`${r.id}|${r.tier}`, r);
const inr = (tier, r, extraIn = 0) => ((r.usage.prompt_tokens + extraIn) * prices[MODEL[tier]].in + r.usage.completion_tokens * prices[MODEL[tier]].out) / 1e6;
const kindOf = (p) => (p.type.startsWith("mcq") ? "option" : "numeric");
const complete = problems.filter((p) => Object.keys(MODEL).every((t) => R.has(`${p.id}|${t}`)));
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

function simulate(F, C, E, thr = CONFIDENCE.threshold) {
  const out = { correct: 0, silent: 0, escalated: 0, inr: [], sec: [] };
  for (const p of complete) {
    const f = R.get(`${p.id}|${F}`);
    const kind = kindOf(p);
    const fa = extractAnswer(stripThinking(f.content), kind);
    let final = fa, cost = inr(F, f, TUTOR_EXTRA_INPUT), sec = f.latencyS, escalated = false, checked = false;
    if (C) {
      const c = R.get(`${p.id}|${C}`);
      cost += inr(C, c);
      const ca = extractAnswer(stripThinking(c.content), kind);
      sec = Math.max(sec, c.latencyS);
      if (fa && ca) {
        const v = verify([f.content, c.content], { kind });
        if (v.confidence >= thr && v.winner && answersMatch(fa, v.winner)) checked = true;
        else if (E) {
          const e = R.get(`${p.id}|${E}`);
          final = extractAnswer(stripThinking(e.content), kind);
          cost += inr(E, e, TUTOR_EXTRA_INPUT);
          sec = f.latencyS + e.latencyS; // the escalation starts after the first answer is read
          escalated = true;
        }
      }
    }
    const ok = matchesGold(final, p.gold, p.type);
    out.correct += ok;
    out.escalated += escalated;
    if (C && checked && !ok) out.silent++;
    out.inr.push(cost);
    out.sec.push(sec);
  }
  const n = complete.length;
  return { F, C: C ?? "-", E: E ?? "-", n, acc: out.correct / n, esc: out.escalated / n, silent: out.silent, inr: mean(out.inr), sec: mean(out.sec), p90: [...out.sec].sort((a, b) => a - b)[Math.floor(n * 0.9)] };
}

const tiers = Object.keys(MODEL);
const results = [];
for (const F of tiers) results.push(simulate(F, null, null));
for (const F of tiers) for (const C of tiers) if (C !== F && C !== "glm") for (const E of [null, "glm", "ds-flash", "105b-med"]) if (E !== F && E !== C) results.push(simulate(F, C, E));
const month = (r) => 240 * EASY_INR + 60 * r.inr;
const fmt = (r) => `| ${r.F} | ${r.C} | ${r.E} | ${(100 * r.acc).toFixed(1)}% | ${(100 * r.esc).toFixed(0)}% | ${r.silent} | ${r.inr.toFixed(3)} | ${r.sec.toFixed(1)} (${r.p90.toFixed(0)}) | ${month(r).toFixed(1)} |`;
const header = "| first | checker | escalation | accuracy | escalated | silent errors | Rs/hard | s/hard (p90) | Rs/month (300 q, 20% hard) |\n|---|---|---|---|---|---|---|---|---|";
const md = [`# Cascade policy replay (${label}, n=${complete.length} problems with every tier answered)`, "", `Easy questions priced at Rs ${EASY_INR.toFixed(4)} each (1.5k in / 1k out on the fast tier, an assumption). Streamed tiers carry ${TUTOR_EXTRA_INPUT} extra prompt tokens.`, "", "Single tiers:", "", header, ...results.filter((r) => r.C === "-").map(fmt), "", "Cascades (sorted by accuracy, then cost):", "", header, ...results.filter((r) => r.C !== "-").sort((a, b) => b.acc - a.acc || a.inr - b.inr).slice(0, 25).map(fmt)].join("\n");
writeFileSync(path.join(here, "results", `policy-${label}.md`), md + "\n");
console.log(md);
