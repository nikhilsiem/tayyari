#!/usr/bin/env node
// Photo-doubt benchmark: renders 8 question photos (printed, handwriting-style, Hindi, tilted, low contrast, a table),
// sends each to /api/chat as a student would, and checks the answer contains the known result. Use it to compare
// vision models: set REASONING_VISION_MODEL (or BACKUP_VISION_MODEL) on a deployment, run, compare the score and times.
//
//   node scripts/journeys/photo-eval.mjs --base https://<deployment> [--runs 1]
// Needs Playwright (preinstalled in the dev container) to draw the photos.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ask, baseUrl, failIfDown, ms, parseArgs } from "./common.mjs";

const args = parseArgs();
const base = baseUrl(args);
const runs = Number(args.runs ?? 1);

// expect: any one of these must appear in the answer (lower-cased, spaces removed).
const CASES = [
  { id: "printed-kinematics", style: "font:26px Georgia", text: "A car starts from rest and accelerates at 2 m/s² for 5 s. Find the distance travelled.", expect: ["25m", "25metre", "25 m"] },
  { id: "handwritten-ph", style: "font:30px 'Comic Sans MS',cursive;color:#1a2a6c", text: "Find the pH of 0.001 M HCl solution.", expect: ["ph=3", "phis3", "ph3", "=3"] },
  { id: "hindi-projectile", style: "font:26px sans-serif", text: "एक गेंद को 20 m/s की चाल से सीधा ऊपर फेंका गया। अधिकतम ऊँचाई ज्ञात कीजिए। (g = 10 m/s²)", expect: ["20m", "20मीटर", "20 m", "२०"] },
  { id: "integral", style: "font:30px 'Times New Roman',serif", text: "Evaluate ∫₀¹ (3x² + 2x) dx", expect: ["=2", "is2", "2.", "equals2", "answer:2", "answeris2"] },
  { id: "moles", style: "font:26px Arial", text: "How many moles of water are there in 36 g of H₂O?", expect: ["2mol", "2moles", "twomoles"] },
  { id: "tilted-series", style: "font:28px 'Comic Sans MS',cursive;transform:rotate(-6deg);transform-origin:left top", text: "Resistors of 2 Ω, 3 Ω and 5 Ω are joined in series. Find the equivalent resistance.", expect: ["10ω", "10ohm", "10 ω"] },
  { id: "low-contrast-mcq", style: "font:24px Arial;color:#8a8a8a", text: "Which organelle is the main site of ATP synthesis? (a) Ribosome (b) Mitochondria (c) Golgi body (d) Lysosome", expect: ["mitochondria", "(b)"] },
  { id: "table-speed", style: "font:22px Arial", text: "<table border=1 cellpadding=8 style='border-collapse:collapse'><tr><th>t (s)</th><td>0</td><td>2</td><td>4</td></tr><tr><th>x (m)</th><td>0</td><td>8</td><td>16</td></tr></table><p>From the table, find the speed of the body.</p>", expect: ["4m/s", "4metre", "4 m/s"] },
];

async function render(dir) {
  const { chromium } = createRequire(import.meta.url)("playwright"); // CommonJS lookup also honours NODE_PATH
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 720, height: 300 } });
  const out = [];
  for (const c of CASES) {
    await page.setContent(`<html><body style="margin:0;background:#fbf8ef;padding:36px;width:640px"><div style="${c.style}">${c.text}</div></body></html>`);
    const file = join(dir, `${c.id}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 75 });
    out.push({ ...c, image: `data:image/jpeg;base64,${readFileSync(file).toString("base64")}` });
  }
  await browser.close();
  return out;
}

await failIfDown(base);
const dir = join(tmpdir(), "brightor-photo-eval");
mkdirSync(dir, { recursive: true });
const cases = await render(dir);
console.log(`Photo benchmark on ${base}: ${cases.length} photos x ${runs} run(s). Photos in ${dir}`);
let pass = 0;
let total = 0;
const times = [];
let model = "";
for (let r = 0; r < runs; r++) {
  for (const c of cases) {
    const res = await ask(base, {
      teacherId: "ananya-jeephysics",
      student: `photo-eval-${Date.now().toString(36)}`,
      messages: [{ role: "user", content: "Solve the question in this photo. Give the final answer clearly." }],
      language: c.id.startsWith("hindi") ? "hi-IN" : "en-IN",
      mode: "text",
      image: c.image,
    });
    total++;
    if (!res.ok) {
      console.log(`  x ${c.id}: HTTP ${res.status} ${res.error}`);
      continue;
    }
    model = res.model ?? model;
    // Answers write maths in LaTeX: "$20 \\text{ m}$", "10\\,\\Omega". Flatten that before matching.
    const flat = res.answer
      .replace(/\\(?:text|mathrm|mathbf)\{([^}]*)\}/g, "$1")
      .replace(/\\Omega/g, "ω")
      .replace(/\\[,;! ]|[${}]/g, "")
      .toLowerCase()
      .replace(/\s+/g, "");
    const ok = c.expect.some((e) => flat.includes(e.toLowerCase().replace(/\s+/g, "")));
    if (ok) pass++;
    times.push(res.first);
    console.log(`  ${ok ? "+" : "x"} ${c.id}: first text ${ms(res.first)}, full ${ms(res.total)}${ok ? "" : `\n      "${res.answer.replace(/\s+/g, " ").slice(-240)}"`}`);
  }
}
times.sort((a, b) => a - b);
console.log(`\nModel ${model || "(unknown)"}: ${pass}/${total} correct, median first text ${ms(times[Math.floor(times.length / 2)])}.`);
