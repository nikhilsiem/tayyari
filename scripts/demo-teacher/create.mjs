#!/usr/bin/env node
// Create the finale demo teacher (JEE physics, real notes in jee-physics-notes.md) on a Brightor deployment.
//
//   node scripts/demo-teacher/create.mjs --photo ./me.jpg [--name "Sharma Sir"] [--gender male|female]
//        [--voice rahulmehta] [--base https://your-deployment.vercel.app]
//
// The photo must be of the person named, used with their consent (the same rule as /teach/new). JPEG/PNG/WebP up to
// 400 KB; a front-facing head-and-shoulders photo works best. Afterwards open the printed manage link once in your
// browser: it keeps the edit key on that device, and "Edit" there lets you line up the lips and eyes exactly.
import { readFileSync } from "node:fs";
import { extname, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(" ")
    .split(/\s+--/)
    .map((a) => a.replace(/^--/, "").trim())
    .filter(Boolean)
    .map((a) => {
      const i = a.indexOf(" ");
      return i < 0 ? [a, "1"] : [a.slice(0, i), a.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);

const base = (args.base ?? "https://tayyari-nikhil-singhs-projects-75e7030a.vercel.app").replace(/\/$/, "");
if (!args.photo) {
  console.error("Missing --photo <path>. Use your own photo, or a tutor's with their written consent.");
  process.exit(1);
}
const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[extname(args.photo).toLowerCase()];
if (!mime) {
  console.error("The photo must be .jpg, .png or .webp");
  process.exit(1);
}
const photo = readFileSync(args.photo);
if (photo.length > 400_000) {
  console.error(`The photo is ${Math.round(photo.length / 1000)} KB; the limit is 400 KB. Resize it to about 768 px on the long side.`);
  process.exit(1);
}
const gender = args.gender === "female" ? "female" : "male";
const name = args.name ?? (gender === "male" ? "Sharma Sir" : "Sharma Ma'am");
const notes = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "jee-physics-notes.md"), "utf8");

const body = {
  name,
  gender,
  tagline: "JEE physics: mechanics made simple, in Hinglish",
  subjects: ["physics"],
  voiceId: args.voice ?? (gender === "male" ? "rahulmehta" : "lakshmi"),
  style:
    "Real-life examples first (cricket, bike, kitchen), then the formula. Speaks Hinglish, the way I talk in class. " +
    "Always asks the student to write the given data and units first. Ends with one shortcut trick for the exam. " +
    "Patient and encouraging; asks one question back to check understanding.",
  // Typical head-and-shoulders boxes; fine-tune in the editor (Edit > Line up your lips and eyes).
  mouth: { cx: 0.5, cy: 0.62, w: 0.14, h: 0.035 },
  eyes: { left: { cx: 0.41, cy: 0.44, w: 0.08, h: 0.03 }, right: { cx: 0.59, cy: 0.44, w: 0.08, h: 0.03 } },
  portrait: `data:${mime};base64,${photo.toString("base64")}`,
  notes,
  consent: true,
  declaration: { kind: "self" },
};

const res = await fetch(`${base}/api/teachers`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const json = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`Failed: HTTP ${res.status}`, json);
  process.exit(1);
}
const id = json.teacher.id;
console.log(`Created ${name} (${id}), ${notes.length.toLocaleString()} characters of notes.`);
console.log(`Student link (share this):  ${base}/t/${id}`);
console.log(`Manage link (open once, keep private):  ${base}/teach/${id}#key=${json.editKey}`);
