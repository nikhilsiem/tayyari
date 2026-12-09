#!/usr/bin/env node
// npm run demo: the whole Brightor demo on this machine, with no AI keys, no internet and no database.
//   1. starts the demo model (scripts/demo/model.mjs) on 127.0.0.1:3911
//   2. starts the app in memory (DATABASE_URL empty) on http://localhost:3100, pointed at that model
//   3. seeds the demo tutor and a week of students (scripts/demo/seed.mjs) and prints the links
// Ctrl+C stops both. Everything lives in memory and is gone when it stops.
//
//   npm run demo [-- --port 3100] [-- --photo me.jpg --consent]
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const pi = args.indexOf("--port");
const port = pi >= 0 ? Number(args[pi + 1]) : 3100;
const passOn = args.filter((a, i) => !(a === "--port" || (pi >= 0 && i === pi + 1)));
const base = `http://localhost:${port}`;

const kids = [];
const stop = () => {
  for (const k of kids) k.kill("SIGTERM");
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

kids.push(spawn(process.execPath, [join(ROOT, "scripts/demo/model.mjs"), "3911"], { stdio: "inherit" }));
const env = {
  ...process.env,
  DATABASE_URL: "", // in memory: demo data never reaches a real database
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || "demo",
  AI_PROVIDER: "free",
  REASONING_API_BASE: "http://127.0.0.1:3911/v1",
  REASONING_API_KEY: "demo",
  REASONING_MODEL: "demo-model",
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_DEMO: "1", // hides the "API key not set" setup note: the demo runs without speech keys on purpose
};
console.log(`Starting the app on ${base} (first start takes a minute) ...`);
const app = spawn("npx", ["next", "dev", "-p", String(port)], { cwd: ROOT, env, stdio: ["ignore", "ignore", "inherit"] });
kids.push(app);
app.on("exit", (c) => {
  console.error(`The app stopped (exit ${c}).`);
  stop();
});

for (let i = 0; i < 120; i++) {
  const ok = await fetch(`${base}/api/health`).then((r) => r.ok, () => false);
  if (ok) break;
  await new Promise((r) => setTimeout(r, 1000));
}
// Compile the pages the demo opens, so the first click is quick.
for (const p of ["/", "/join", "/chat", "/for-teachers", "/admin"]) await fetch(base + p).catch(() => {});
const seed = spawn(process.execPath, [join(ROOT, "scripts/demo/seed.mjs"), "--url", base, ...passOn], { stdio: "inherit" });
seed.on("exit", (c) => {
  if (c) console.error("Seeding failed; the app is still running.");
  else console.log("Open the student link on one phone or window and the tutor link on another. Ctrl+C to stop.");
});
