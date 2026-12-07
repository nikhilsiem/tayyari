#!/usr/bin/env node
// Teacher journey, end to end, against a running Brightor app:
//   1. Onboarding: profile, photo, voice, teaching style, consent      (POST /api/teachers)
//   2. Study material in any form: PDF, Word, text/Markdown, web page,
//      class recordings or voice notes (transcribed)                   (POST /api/teachers/transcribe, PATCH notes)
//   3. Students ask: questions answered from those notes, timed for
//      latency, plus one question outside them that must go back to
//      the teacher instead of being made up                             (POST /api/chat, voice mode)
//   4. The teacher's dashboard: questions, topics, flagged doubts      (GET /api/teachers/<id>/stats)
//
//   node scripts/journeys/teacher.mjs                                   # sample JEE physics notes, local app
//   node scripts/journeys/teacher.mjs --material notes.pdf --material class-3.m4a --material ch6.docx \
//        --name "Sharma Sir" --subject physics --photo me.jpg --consent \
//        --ask "River-boat mein shortest time kaise?" --ask "Friction ka coefficient kya hota hai?"
//   node scripts/journeys/teacher.mjs --base https://<deployment> --delete
//
// Options:
//   --base <url>        app to test (default http://localhost:3000, or $BRIGHTOR_BASE)
//   --material <file>   repeatable; default: scripts/demo-teacher/jee-physics-notes.md
//   --name, --gender male|female, --subject <physics|chemistry|maths|biology> (repeatable), --tagline, --style, --voice
//   --photo <file>      the teacher's own photo, or one they gave written consent for; needs --consent.
//                       Without it a fictional AI-generated face is used and the teacher is named "Test teacher".
//   --ask "<question>"  repeatable; default: questions that match the sample notes
//   --language <bcp47>  language setting of the student's app (default hi-IN; the reply follows what the student types)
//   --mode voice|text   (default voice: shorter answers, warmed connections, the lowest-latency path)
//   --delete            delete the teacher at the end (otherwise the student and manage links are printed)
import { readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ask, baseUrl, failIfDown, list, ms, parseArgs, printTurn, summary } from "./common.mjs";
import { buildNotes } from "./materials.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../..");
const args = parseArgs();
const base = baseUrl(args);
const mode = args.mode === "text" ? "text" : "voice";
const language = typeof args.language === "string" ? args.language : "hi-IN";

const SAMPLE_QUESTIONS = [
  "Sir, projectile ka range maximum kab hota hai aur kyun?",
  "River-boat mein shortest time aur shortest path mein kya farak hai?",
  "Block incline pe hai, friction kab static se kinetic ho jaata hai?",
  "Vertical circle mein top pe minimum speed kitni chahiye?",
  "What is the work-energy theorem? Give one JEE-type example.",
  "Kal ke unit test mein kaunse chapters aayenge?", // not in any notes: must be sent back to the teacher
];

function step(n, s) {
  console.log(`\n${n}. ${s}`);
}

// ---------------------------------------------------------------- 1. Onboarding
await failIfDown(base);
console.log(`Brightor teacher journey on ${base} (${mode} mode)`);
step(1, "Onboarding");

let photoPath = typeof args.photo === "string" ? args.photo : null;
if (photoPath && !args.consent) {
  console.error("  --photo needs --consent: use your own photo, or a tutor's with their written consent.");
  process.exit(1);
}
const fictional = !photoPath;
photoPath ??= join(ROOT, "public/avatar/house/tara.jpg"); // AI-generated: this person does not exist
const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[extname(photoPath).toLowerCase()];
if (!mime) throw new Error("--photo must be .jpg, .png or .webp");
const photo = readFileSync(photoPath);
if (photo.length > 400_000) throw new Error(`photo is ${Math.round(photo.length / 1000)} KB; the limit is 400 KB (resize to ~768 px)`);

const gender = args.gender === "male" ? "male" : args.gender === "female" ? "female" : fictional ? "female" : "male";
const subjects = list(args.subject).length ? list(args.subject) : ["physics"];
const profile = {
  name: typeof args.name === "string" ? args.name : fictional ? "Test teacher" : gender === "male" ? "Sharma Sir" : "Sharma Ma'am",
  gender,
  tagline: typeof args.tagline === "string" ? args.tagline : `${subjects.join(" and ")} for JEE, NEET and boards, in Hinglish`,
  subjects,
  voiceId: typeof args.voice === "string" ? args.voice : gender === "male" ? "rahulmehta" : "lakshmi",
  style:
    typeof args.style === "string"
      ? args.style
      : "Real-life examples first, then the formula. Speaks Hinglish, the way I talk in class. Asks the student to write the given data and units first. Patient; ends with one question back to check understanding.",
  mouth: { cx: 0.5, cy: 0.62, w: 0.14, h: 0.035 },
  eyes: { left: { cx: 0.43, cy: 0.47, w: 0.08, h: 0.03 }, right: { cx: 0.57, cy: 0.47, w: 0.08, h: 0.03 } },
  portrait: `data:${mime};base64,${photo.toString("base64")}`,
  consent: true, // likeness, voice and AI disclosure: the same three ticks as /teach/new
};

let t0 = performance.now();
let r = await fetch(`${base}/api/teachers`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(profile) });
let j = await r.json().catch(() => ({}));
if (!r.ok) {
  console.error(`  Could not create the teacher: HTTP ${r.status} ${j.error ?? ""}`);
  process.exit(1);
}
const id = j.teacher.id;
const editKey = j.editKey;
console.log(`  Created "${profile.name}" (${id}) in ${ms(performance.now() - t0)}: ${subjects.join(", ")}, voice ${profile.voiceId}${fictional ? ", fictional AI-generated photo" : ""}`);

// ---------------------------------------------------------------- 2. Study material
step(2, "Study material");
const files = list(args.material).length ? list(args.material) : [join(ROOT, "scripts/demo-teacher/jee-physics-notes.md")];
const { notes, log } = await buildNotes(base, files);
for (const l of log) {
  const name = l.file.replace(`${ROOT}/`, "");
  console.log(l.ok ? `  + ${name}: ${l.kind}, ${l.chars.toLocaleString()} characters (${l.secs.toFixed(1)}s)` : `  x ${name}: ${l.error}`);
}
if (!notes) {
  console.error("  No material could be read, so there is nothing to answer from.");
  process.exit(1);
}
t0 = performance.now();
r = await fetch(`${base}/api/teachers/${id}`, {
  method: "PATCH",
  headers: { "content-type": "application/json", "x-edit-key": editKey },
  body: JSON.stringify({ notes }),
});
j = await r.json().catch(() => ({}));
if (!r.ok) {
  console.error(`  Upload failed: HTTP ${r.status} ${j.error ?? ""}`);
  process.exit(1);
}
const uploaded = performance.now();
console.log(`  Uploaded ${notes.length.toLocaleString()} characters of notes in ${ms(uploaded - t0)}${notes.length >= 150_000 ? " (cut at the 150,000-character limit)" : ""}`);

// ---------------------------------------------------------------- 3. Students ask
step(3, `Students ask (${mode} mode, each question from a different student)`);
const questions = list(args.ask).length ? list(args.ask) : SAMPLE_QUESTIONS;
const results = [];
for (const [i, q] of questions.entries()) {
  const res = await ask(base, {
    teacherId: id,
    student: `journey-student-${i + 1}`,
    messages: [{ role: "user", content: q }],
    language,
    mode,
  });
  if (i === 0 && res.ok) console.log(`  Ready to answer ${ms(performance.now() - uploaded)} after the upload finished.`);
  results.push(res);
  printTurn(i + 1, q, res);
}
summary(results);
const own = results.filter((x) => x.grounding === "own").length;
const check = results.filter((x) => x.grounding === "check").length;
console.log(`  ${own} answered from the teacher's notes, ${check} sent back to the teacher to check.`);

// ---------------------------------------------------------------- 4. Dashboard
step(4, "What the teacher sees on their dashboard");
await new Promise((res) => setTimeout(res, 1500)); // events are written after each answer finishes
r = await fetch(`${base}/api/teachers/${id}/stats?days=1`, { headers: { "x-edit-key": editKey } });
if (r.ok) {
  const s = await r.json();
  const len = (v) => (Array.isArray(v) ? v.length : 0);
  const pc = (v) => `${Math.round((v ?? 0) * 100)}%`;
  const line = `${s.students ?? 0} students · ${s.questions ?? 0} questions · ${pc(s.voiceShare)} by voice · ${pc(s.ownNoteShare)} answered from your notes · ${len(s.topics)} topics · ${len(s.gaps)} doubts to check`;
  console.log(`  ${line}`);
} else {
  console.log(`  Dashboard unavailable: HTTP ${r.status}`);
}

if (args.delete) {
  r = await fetch(`${base}/api/teachers/${id}`, { method: "DELETE", headers: { "x-edit-key": editKey } });
  console.log(`\nDeleted the teacher (${r.status}).`);
} else {
  console.log(`\nStudent link:  ${base}/t/${id}`);
  console.log(`Manage link (keep private):  ${base}/teach/${id}#key=${editKey}`);
}
