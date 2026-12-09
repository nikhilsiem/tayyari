#!/usr/bin/env node
// Fills a LOCAL Brightor (DATABASE_URL empty, in-memory) with a demo tutor and a week of batch activity, so the whole
// student and tutor journey can be shown end to end. Refuses any address that is not this machine: demo data never goes
// into the preview or production database (CLAUDE.md, "Production data").
//
//   node scripts/demo/seed.mjs --url http://localhost:3100 [--photo me.jpg --consent]
//
// The tutor, "Sharma Sir", is fictional and has no photo (the initials tile) unless you give your own photo with
// --consent. Their notes are the real JEE physics notes in scripts/demo-teacher/jee-physics-notes.md.
// Writes the links to scripts/demo/.links.json (not committed) and prints them.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (arg("url") ?? "http://localhost:3100").replace(/\/+$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error(`Refusing ${base}: the demo seeds only a local app (localhost). Demo data never goes into a deployed database.`);
  process.exit(2);
}

const j = async (r) => {
  const t = await r.text();
  try {
    return JSON.parse(t);
  } catch {
    return { raw: t.slice(0, 200) };
  }
};
const post = (path, body, headers = {}) =>
  fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

// ---- 1. The tutor ----
const notes = readFileSync(join(HERE, "../demo-teacher/jee-physics-notes.md"), "utf8");
let portrait;
if (arg("photo")) {
  if (!args.includes("--consent")) {
    console.error("--photo needs --consent: use your own photo, or a tutor's with their written consent.");
    process.exit(1);
  }
  const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[extname(arg("photo")).toLowerCase()];
  portrait = `data:${mime};base64,${readFileSync(arg("photo")).toString("base64")}`;
} else if (!args.includes("--no-photo")) {
  // Default: sharma-sir.jpg, an AI-generated person who does not exist (free generator, like the house tutors' photos).
  portrait = `data:image/jpeg;base64,${readFileSync(join(HERE, "sharma-sir.jpg")).toString("base64")}`;
}
const created = await j(
  await post("/api/teachers", {
    name: "Sharma Sir",
    gender: "male",
    tagline: "JEE physics: mechanics made simple, in Hinglish",
    subjects: ["physics"],
    voiceId: "rahulmehta",
    style:
      "Real-life examples first (cricket, bike, kitchen), then the formula. Speaks Hinglish, the way I talk in class. " +
      "Always asks the student to write the given data and units first. Ends with one shortcut trick for the exam.",
    notes,
    ...(portrait ? { portrait } : {}),
    consent: true,
    declaration: { kind: "self" },
  }),
);
if (!created.teacher) {
  console.error("Could not create the demo tutor:", created);
  process.exit(1);
}
const id = created.teacher.id;
const key = created.editKey;
const H = { "x-edit-key": key };

// Notes as knowledge cards, one per line, under the page's heading (the AI cites these: "from Sharma Sir's notes").
const cards = [];
let topic = "";
for (const line of notes.split("\n")) {
  const h = /^#\s+(.+?)(\s*\(p\.\s*\d+\))?$/.exec(line);
  if (h) topic = h[1];
  else if (line.trim().length > 20) cards.push({ kind: /trap|mistake|NOT/i.test(line) ? "mistake" : /trick|rule|Say it|My /i.test(line) ? "method" : "fact", topic, body: line.trim() });
}
await post(`/api/teachers/${id}/knowledge`, { cards }, H);
// Check only the unsure ones, hints first: answers from the notes go out at once; anything else waits for Sharma Sir.
await post(`/api/teachers/${id}/settings`, { answerMode: "unsure", hintsFirst: true }, H);
const hw = await j(await post(`/api/teachers/${id}/homework`, { text: "HC Verma chapter 4 (projectile motion), questions 1 to 10" }, H));
await post(`/api/teachers/${id}/homework`, { text: "Revise the river-boat cases: shortest time and shortest path" }, H);
const access = await j(await post(`/api/teachers/${id}/access`, { batchOnly: true }, H));
const code = access.joinCode;

// ---- 2. A week of students ----
// Each student joins with the batch code, then asks. Different ids, as different phones would be.
const students = ["asha", "ravi", "meera", "kabir", "zoya"];
const cookies = {};
for (const [i, s] of students.entries()) {
  const r = await post(`/api/teachers/${id}/join`, { code }, { "x-forwarded-for": `10.20.0.${i + 1}` });
  cookies[s] = (r.headers.get("set-cookie") ?? "").split(";")[0];
}
const ask = async (s, content, history = []) => {
  const r = await post(
    "/api/chat",
    { messages: [...history, { role: "user", content }], language: /[ऀ-ॿ]/.test(content) ? "hi-IN" : "en-IN", exam: "jee", mode: "text", teacherId: id },
    { "x-vigya-student": `demo-${s}`, "x-forwarded-for": `10.20.0.${students.indexOf(s) + 1}`, cookie: cookies[s] },
  );
  return { text: await r.text(), grounding: r.headers.get("x-brightor-grounding") ?? "" };
};
const asked = [
  ["asha", "Why is the range of a projectile maximum at 45 degrees?"],
  ["ravi", "A ball is thrown at 20 m/s at 30 degrees. Find the range."],
  ["meera", "If one stone is dropped and one is thrown horizontally from the same height, which lands first?"],
  ["kabir", "How should I point the boat to cross a river in the shortest time?"],
  ["zoya", "Atwood machine: how do I find the acceleration?"],
  ["asha", "प्रक्षेप्य की अधिकतम ऊँचाई कैसे निकालें?"],
  ["ravi", "What is the efficiency of a Carnot engine?"],
  ["kabir", "Is the velocity zero at the highest point of a projectile?"],
  ["meera", "Why is the range of a projectile maximum at 45 degrees on level ground?"],
  ["zoya", "Explain entropy in simple words for JEE"],
  // Asked twice and not in his notes: the top of "Teach what your AI missed" on the tutor page.
  ["kabir", "What is the efficiency of a Carnot engine?"],
];
const outcomes = [];
for (const [s, q] of asked) {
  const r = await ask(s, q);
  outcomes.push(`${s}: ${r.grounding || "answered"}  ${q}`);
}
await new Promise((r) => setTimeout(r, 2000)); // the app writes dashboard events and inbox threads just after each answer

// ---- 3. Sharma Sir has already checked a few ----
const box = await j(await fetch(`${base}/api/teachers/${id}/inbox`, { headers: H }));
const sent = box.answers ?? [];
const act = (tid, action, text = "") => post(`/api/teachers/${id}/inbox`, { id: tid, action, text, scope: "student" }, H);
if (sent[0]) await act(sent[0].id, "approve");
if (sent[1]) await act(sent[1].id, "approve");
if (sent[2]) await act(sent[2].id, "correct", "Right idea. One more JEE trap: at the top the speed is u cos θ, not zero. Write it next to the formula.");
// Two students mark the homework done.
for (const s of ["asha", "meera"]) {
  await fetch(`${base}/api/homework?teacher=${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-vigya-student": `demo-${s}`, cookie: cookies[s] },
    body: JSON.stringify({ id: hw.homework?.id ?? hw.id ?? "" }),
  }).catch(() => {});
}
const after = await j(await fetch(`${base}/api/teachers/${id}/inbox`, { headers: H }));

const links = {
  student: `${base}/t/${id}`,
  join: `${base}/join`,
  code,
  tutor: `${base}/teach/${id}#key=${key}`,
  admin: `${base}/admin`,
  id,
  key,
};
writeFileSync(join(HERE, ".links.json"), JSON.stringify(links, null, 2));
console.log(`\nDemo ready on ${base} (in memory: it is gone when the app stops)\n`);
for (const o of outcomes) console.log("  " + o);
console.log(`\n  Waiting for Sharma Sir now: ${after.held?.length ?? 0} held answers, ${after.asks?.length ?? 0} asks, ${after.answers?.length ?? 0} sent answers to review\n`);
console.log(`  Student:  ${links.student}   (batch code ${code})`);
console.log(`  Tutor:    ${links.tutor}`);
console.log(`  Owner:    ${links.admin}   (token: the ADMIN_TOKEN the app runs with; npm run demo uses "demo")\n`);
