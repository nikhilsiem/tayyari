#!/usr/bin/env node
// Is a deployment ready for the tutor pilot (docs/PILOT.md)? Read-only: it only sends GET requests, never creates a
// teacher, student or answer, and never calls the AI or speech vendors (/api/health checks configuration and the database).
//
//   npm run readiness -- --url https://<preview or production address> [--teacher <id>]
//   ADMIN_TOKEN in the environment adds the owner checks (/admin data and the CSV). The token is never printed.
//   --no-speech: the deployment runs on the browser's own voice on purpose (no speech keys); speech is then reported, not failed.
//   It does not ask a question or touch the inbox: that would write to the deployment's database. The held-answer path is
//   checked locally (lib/server/tutor-pilot.test.ts, verify/thread-flow.check.mjs).
//
// Prints one line per check: PASS or FAIL, the time it took and what it saw. Exits 1 when any check fails.
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (arg("url") ?? "").replace(/\/+$/, "");
if (!/^https?:\/\/[^/]+/.test(base)) {
  console.error("Give the deployment to check: npm run readiness -- --url https://...  (there is no default, on purpose)");
  process.exit(2);
}
const teacher = arg("teacher");
const token = process.env.ADMIN_TOKEN ?? "";
const SLOW_MS = Number(arg("slow-ms") ?? 3000);
const noSpeech = args.includes("--no-speech");
// A local run (localhost, 127.x) has no database and no shared limits by design: those two lines are INFO there, not FAIL.
const local = /^https?:\/\/(localhost|127\.\d+\.\d+\.\d+|\[::1\])(:\d+)?$/.test(base);

const results = [];
async function check(name, path, test, headers = {}, { deployOnly = false } = {}) {
  const t0 = performance.now();
  let line;
  try {
    const r = await fetch(base + path, { headers, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const body = await r.text();
    const ms = Math.round(performance.now() - t0);
    const why = test(r, body);
    const ok = why === true;
    line = { name, ok, ms, note: ok ? (ms > SLOW_MS ? `slow (over ${SLOW_MS} ms)` : `${r.status}`) : `${r.status}: ${why}` };
  } catch (e) {
    line = { name, ok: false, ms: Math.round(performance.now() - t0), note: e.name === "TimeoutError" ? "no answer in 20 s" : e.message };
  }
  const info = !line.ok && deployOnly && local;
  if (info) line = { ...line, ok: true, note: `${line.note}; local run, needed on a deployment` };
  results.push(line);
  console.log(`${info ? "INFO" : line.ok ? "PASS" : "FAIL"}  ${String(line.ms).padStart(5)} ms  ${line.name}  (${line.note})`);
}
const status200 = (r) => r.status === 200 || `expected 200`;
// React separates text pieces with <!-- --> in the HTML; read the page as a person would.
const has = (re, what) => (r, body) => (r.status !== 200 ? "expected 200" : re.test(body.replace(/<!-- -->/g, "")) || `the page does not show ${what}`);
const json = (fn) => (r, body) => {
  if (r.status !== 200) return "expected 200";
  try {
    return fn(JSON.parse(body));
  } catch {
    return "not JSON";
  }
};

console.log(`Readiness of ${base}${token ? " (with owner checks)" : " (no ADMIN_TOKEN: owner checks skipped)"}\n`);
// A deployment without its database keeps held answers in one server's memory, where they vanish: that is a failure.
await check("health: AI configured", "/api/health", json((j) => (j.ok && j.ai ? true : `ok=${j.ok} ai=${j.ai}`)));
await check("health: database up", "/api/health", json((j) => (j.db === "ok" ? true : `db=${j.db}${j.db === "off" ? " (no DATABASE_URL: held answers would live in memory and vanish)" : ""}`)), {}, { deployOnly: true });
await check("health: rate limits shared across servers", "/api/health", json((j) => (j.sharedLimits ? true : "sharedLimits=false: each server counts on its own (set the shared store, docs/ARCHITECTURE.md section 12)")), {}, { deployOnly: true });
if (noSpeech) {
  const r = await fetch(base + "/api/config").then((x) => x.json()).catch(() => null);
  console.log(`INFO  speech: tts=${r?.serverTTS} stt=${r?.serverSTT} (--no-speech: not a failure)`);
} else await check("speech configured", "/api/config", json((j) => (j.serverTTS && j.serverSTT ? true : `tts=${j.serverTTS} stt=${j.serverSTT} (browser voice only; pass --no-speech if that is intended)`)));
await check("home page", "/", status200);
await check("offer page shows the trial", "/for-teachers", has(/30-day free trial/, "the 30-day trial"));
await check("offer page price arm ?p=1499", "/for-teachers?p=1499", has(/1,499/, "Rs 1,499"));
await check("create-a-teacher page", "/teach/new", status200);
await check("embed widget script", "/embed.js", status200);
if (teacher) await check(`tutor landing /t/${teacher}`, `/t/${encodeURIComponent(teacher)}`, status200);
if (token) {
  const auth = { Authorization: `Bearer ${token}` };
  await check("admin: pilot numbers (cost, signals)", "/api/admin/pilot?weeks=1", json((j) => (Array.isArray(j.month?.cost) && Array.isArray(j.tutors) ? true : "unexpected shape")), auth);
  await check("admin: weekly signals CSV", "/api/admin/pilot?weeks=1&format=csv", (r, body) => (r.status === 200 && body.startsWith("teacher_id,") ? true : "no CSV header"), auth);
  await check("admin: teachers and plans", "/api/admin/teachers", json((j) => (Array.isArray(j.teachers) ? true : "unexpected shape")), auth);
}
await check("admin data refuses without a token", "/api/admin/pilot", (r) => (r.status === 401 ? true : `expected 401, an open admin endpoint`));

const failed = results.filter((r) => !r.ok);
const slow = results.filter((r) => r.ok && r.ms > SLOW_MS);
console.log(`\n${results.length - failed.length} of ${results.length} pass${slow.length ? `, ${slow.length} slow` : ""}. Times are from this machine to the server, one request each.`);
process.exit(failed.length ? 1 : 0);
