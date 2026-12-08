#!/usr/bin/env node
// Peak test for the chat path (docs/PILOT.md): many students asking at once, for a fixed time.
//
//   npm run peak -- --url http://localhost:3100 [--users 40] [--seconds 60] [--teacher <id>] [--think-ms 3000] [--same-ip]
//
// Local only, on purpose: every answer writes dashboard rows and may call the AI vendor, so this refuses any address
// that is not this machine. Run the app with DATABASE_URL empty (in memory) and, to measure the app and not a vendor's
// free-tier limits, point REASONING_API_BASE at a stand-in model (the 100x run used .100x/fake-llm.mjs). The numbers
// are this machine's, not production's: the vendors' limits at peak are a question for the vendor quote
// (docs/VENDOR-QUOTES.md).
//
// Each virtual student has its own student id. By default each also has its own address; --same-ip puts the whole
// batch behind one address, as a coaching room's wifi does, so the per-address limit is measured too. 429 answers are
// counted apart. Prints first-byte and full-answer times (p50, p95, p99), answers a second and
// errors. Exits 1 when more than 1% of answers fail.
const args = process.argv.slice(2);
const arg = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const base = String(arg("url", "")).replace(/\/+$/, "");
let host = "";
try {
  host = new URL(base).hostname;
} catch {}
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
  console.error("peak runs against this machine only: --url http://localhost:<port>. It refuses previews and production, whose data and vendor quota are real.");
  process.exit(2);
}
const users = Math.max(1, Number(arg("users", 40)));
const seconds = Math.max(1, Number(arg("seconds", 60)));
const thinkMs = Math.max(0, Number(arg("think-ms", 3000)));
const teacher = arg("teacher");
const sameIp = args.includes("--same-ip");

const QUESTIONS = [
  "Why is the range of a projectile maximum at 45 degrees?",
  "What is the difference between speed and velocity?",
  "Explain Newton's third law with an example.",
  "How do I find the equivalent resistance of resistors in parallel?",
  "What is the SI unit of electric charge and why?",
];
const first = [];
const full = [];
const codes = new Map();
let errors = 0;
let limited = 0;
const end = Date.now() + seconds * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function student(n) {
  const headers = { "Content-Type": "application/json", "x-vigya-student": `peak-${n}`, "x-forwarded-for": sameIp ? "10.77.0.1" : `10.77.${(n >> 8) & 255}.${n & 255}` };
  await sleep(Math.random() * Math.min(thinkMs, 2000)); // students do not all press send on the same millisecond
  let i = n;
  while (Date.now() < end) {
    const q = QUESTIONS[i++ % QUESTIONS.length];
    const t0 = performance.now();
    try {
      const r = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: [{ role: "user", content: q }], language: "en-IN", exam: "jee", mode: "text", ...(teacher ? { teacherId: teacher } : {}) }),
        signal: AbortSignal.timeout(60_000),
      });
      codes.set(r.status, (codes.get(r.status) ?? 0) + 1);
      if (r.status === 429) limited++;
      if (!r.ok || !r.body) {
        if (r.status !== 429) errors++;
        await r.text().catch(() => {});
      } else {
        const reader = r.body.getReader();
        let got = false;
        for (;;) {
          const { done, value } = await reader.read();
          if (!got && value?.length) {
            first.push(performance.now() - t0);
            got = true;
          }
          if (done) break;
        }
        full.push(performance.now() - t0);
      }
    } catch {
      errors++;
      codes.set("network", (codes.get("network") ?? 0) + 1);
    }
    await sleep(thinkMs * (0.5 + Math.random()));
  }
}

const pct = (xs, p) => {
  if (!xs.length) return "–";
  const s = [...xs].sort((a, b) => a - b);
  return `${Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))])} ms`;
};
console.log(`Peak test: ${users} students for ${seconds} s against ${base}${teacher ? ` (teacher ${teacher})` : ""}, about ${thinkMs} ms between questions each${sameIp ? ", all behind one address" : ""}`);
const t0 = Date.now();
await Promise.all(Array.from({ length: users }, (_, n) => student(n)));
const took = (Date.now() - t0) / 1000;
const total = full.length + errors + limited;
console.log(`\nanswers      ${full.length} in ${took.toFixed(1)} s (${(full.length / took).toFixed(1)} a second)`);
console.log(`first byte   p50 ${pct(first, 50)}  p95 ${pct(first, 95)}  p99 ${pct(first, 99)}`);
console.log(`full answer  p50 ${pct(full, 50)}  p95 ${pct(full, 95)}  p99 ${pct(full, 99)}`);
console.log(`errors       ${errors} of ${total}; rate limited (429) ${limited}`);
console.log(`status codes ${[...codes.entries()].map(([k, v]) => `${k}: ${v}`).join(", ")}`);
console.log("These are this machine's numbers with whatever model the app was pointed at; they are not production's.");
process.exit(total && errors / total > 0.01 ? 1 : 0);
