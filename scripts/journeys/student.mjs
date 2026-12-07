#!/usr/bin/env node
// Student journey, end to end, against a running Brightor app: one student asks several questions across subjects,
// each to a different tutor, in the language they think in, with a follow-up in each conversation (the tutor sees the
// earlier turns). Every answer is timed and shows where it came from.
//
//   node scripts/journeys/student.mjs                         # default plan below, local app
//   node scripts/journeys/student.mjs --base https://<deployment> --mode text
//   node scripts/journeys/student.mjs --plan my-plan.json     # [{ "teacher": "<id>", "exam": "jee", "language": "hi-IN", "questions": ["...", "..."] }]
//   node scripts/journeys/student.mjs --photo question.jpg    # also ask one question as a photo (first tutor)
//
// Options: --base <url> (default http://localhost:3000 or $BRIGHTOR_BASE), --mode voice|text (default voice),
//          --plan <json>, --photo <jpg|png|webp>, --student <id> (default a new id each run, so memory starts empty)
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { ask, baseUrl, failIfDown, ms, parseArgs, printTurn, summary } from "./common.mjs";

const args = parseArgs();
const base = baseUrl(args);
const mode = args.mode === "text" ? "text" : "voice";
const student = typeof args.student === "string" ? args.student : `journey-${Date.now().toString(36)}`;

// One student preparing for JEE/NEET and boards, switching subjects and tutors the way a real evening of study goes.
const DEFAULT_PLAN = [
  {
    teacher: "ananya-jeephysics", exam: "jee", language: "en-IN",
    questions: ["When is the range of a projectile maximum, and why at 45 degrees?", "And if it is thrown from the top of a tower, is it still 45?"],
  },
  {
    teacher: "zoya-neetchemistry", exam: "neet", language: "hi-IN",
    questions: ["Ma'am, SN1 aur SN2 mein farak simple tarike se samjhao", "Tertiary alkyl halide kaunsa follow karega aur kyun?"],
  },
  {
    teacher: "rohan-jeemaths", exam: "jee", language: "hi-IN",
    questions: ["Integration by parts kab use karte hain? ILATE kya hai?", "∫ x e^x dx karke dikhao step by step"],
  },
  {
    teacher: "rupa-biology", exam: "neet", language: "hi-IN",
    questions: ["Mitosis aur meiosis mein main difference kya hai?", "Crossing over kis stage mein hota hai?"],
  },
  {
    teacher: "nila-maths", exam: "school", language: "ta-IN",
    questions: ["இருபடிச் சமன்பாட்டின் மூலங்களை எப்படி கண்டுபிடிப்பது?", "x² - 5x + 6 = 0 தீர்த்துக் காட்டுங்கள்"],
  },
  {
    teacher: "sravani-science10", exam: "school", language: "te-IN",
    questions: ["Ohm's law ante enti? Oka example tho cheppandi", "Resistance double aithe current emavutundi?"],
  },
];

const plan = typeof args.plan === "string" ? JSON.parse(readFileSync(args.plan, "utf8")) : DEFAULT_PLAN;

let image;
if (typeof args.photo === "string") {
  const mime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" }[extname(args.photo).toLowerCase()];
  if (!mime) throw new Error("--photo must be .jpg, .png or .webp");
  image = `data:${mime};base64,${readFileSync(args.photo).toString("base64")}`;
}

await failIfDown(base);
// Show real names; a tutor id the app does not know falls back to Vigya, which the X-Brightor-Teacher header reveals.
const known = await fetch(`${base}/api/teachers?ids=${plan.map((p) => p.teacher).join(",")}`)
  .then((r) => r.json())
  .then((j) => new Map((j.teachers ?? []).map((t) => [t.id, t.name])))
  .catch(() => new Map());

console.log(`Brightor student journey on ${base} (${mode} mode), student ${student}`);
const results = [];
let n = 0;
for (const p of plan) {
  const name = known.get(p.teacher) ?? p.teacher;
  console.log(`\n${name} (${p.teacher}), ${p.exam ?? "any exam"}, ${p.language}`);
  const history = [];
  const qs = image && p === plan[0] ? ["Is sawaal ko solve karo (photo)", ...p.questions] : p.questions;
  for (const q of qs) {
    history.push({ role: "user", content: q });
    const res = await ask(base, {
      teacherId: p.teacher,
      student,
      messages: history,
      language: p.language,
      exam: p.exam,
      mode,
      image: image && q.endsWith("(photo)") ? image : undefined,
    });
    if (res.ok && res.teacher !== p.teacher) console.log(`  ! answered by "${res.teacher}", not ${p.teacher}: is that tutor id right?`);
    printTurn(++n, q, res);
    results.push(res);
    // Keep the conversation going: the next question is a follow-up that only makes sense with this answer.
    history.push({ role: "assistant", content: res.ok ? res.answer || res.spoken : "(no answer)" });
  }
}

summary(results);
const by = (g) => results.filter((r) => r.grounding === g).length;
console.log(`  Sources: ${by("own")} from a tutor's own notes, ${by("syllabus")} from syllabus notes, ${by("check")} flagged to check.`);
