// Pure normalisers for the community PYQ datasets (see scripts/kb/import-pyqs.mjs). Each returns a practice question in the
// shape of content/questions.json (plus provenance fields), or null when the row is not safe to show to a student.
// The datasets are OCR / hand-typed copies of exam papers, so the filters are strict: a dropped question costs nothing,
// a broken one (missing symbols, a wrong key, an image we cannot show) costs a student's trust.

/** JSON double-escaping (two backslashes before a letter) and the \\( \\) / \\[ \\] delimiters -> the $...$ form the app renders. */
export function fixLatex(s) {
  return String(s ?? "")
    .replace(/\\\\(?=[A-Za-z{}()[\]|,;:!])/g, "\\")
    .replace(/\\\[\s*([\s\S]*?)\s*\\\]/g, (_, m) => "$$" + m + "$$")
    .replace(/\\\(\s*([\s\S]*?)\s*\\\)/g, (_, m) => "$" + m + "$");
}

const clean = (s) => fixLatex(s).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/** Legacy-font Hindi (Kruti Dev) that came through the OCR as Latin gibberish, and other garble markers. */
const GARBLE = /(\[IMAGE\]|\bgSa\b|\bvkSj\b|\bds\b.*\bdk\b|fd;k|\?kuRo|yEck|\bleku\b|\bvuqikr|\bgS\b|\bgksrk|\bdh\b.*\bgS)/;
/** The OCR dropped a number or symbol: "is times the sum", "densities and each of". */
const HOLE = /\b(is|are|be|equals?|has|have)\s+(times|of the|than|percent)\b|\bdensities and\b|\b(equals?|is)\s*[.?]\s*$/i;
const DOUBLE_SPACE_HOLE = /\b(of|is|are|and|with|by|in|to)\s{2,}(and|of|is|are|the)\b/i;

export function balanced(s) {
  const dollars = (s.match(/(?<!\\)\$/g) ?? []).length;
  if (dollars % 2) return false;
  let depth = 0;
  for (const ch of s) {
    if (ch === "{") depth++;
    else if (ch === "}" && --depth < 0) return false;
  }
  return depth === 0 && !/\{\s*\}/.test(s.replace(/\\\\/g, ""));
}

export function usableText(s) {
  return !!s && !GARBLE.test(s) && !DOUBLE_SPACE_HOLE.test(s) && !HOLE.test(s) && balanced(s) && !/\\begin\{tabular\}|\\\\begin/.test(s);
}

/** Dataset solutions are often garbled or contradict the key; keep one only when it reads cleanly, and mark it community-sourced. */
export function usableSolution(s) {
  const t = clean(s);
  return t.length >= 40 && usableText(t) ? t : "";
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const dedupeKey = (q) => norm(q.question).slice(0, 160);

const SUBJECT = { physics: "physics", chemistry: "chemistry", mathematics: "maths", maths: "maths", math: "maths", biology: "biology" };
const DIFFICULTY = (d) => (/^easy/i.test(d ?? "") && !/tough|moderate/i.test(d) ? 1 : /tough|hard|difficult/i.test(d ?? "") && !/easy|moderate/i.test(d) ? 3 : 2);
const titleCase = (s) => clean(s).replace(/\s+/g, " ").replace(/^./, (c) => c.toUpperCase());
const KEYS = ["A", "B", "C", "D"];

function mcq(base, optionTexts, index0) {
  if (optionTexts.length !== 4 || !Number.isInteger(index0) || index0 < 0 || index0 > 3) return null;
  const texts = optionTexts.map(clean);
  if (texts.some((t) => !t || !usableText(t)) || new Set(texts.map(norm)).size !== 4) return null;
  return { ...base, type: "mcq", options: texts.map((text, i) => ({ key: KEYS[i], text })), answer: KEYS[index0] };
}

/** soughed/jee-main-questions (CC-BY-4.0): one JSONL row per question. */
export function fromSoughed(r) {
  const subject = SUBJECT[String(r.subject ?? "").toLowerCase()];
  const question = clean(r.question);
  if (!subject || r.has_image || (r.question_images ?? []).length || !usableText(question) || question.length < 25) return null;
  const solution = usableSolution(r.solution);
  const base = {
    id: `pyq-jm-${String(r.question_id).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    exam: ["jee"],
    subject,
    unitId: "pyq",
    topic: titleCase(r.topic || `JEE Main ${subject}`),
    difficulty: DIFFICULTY(r.difficulty),
    question,
    solution,
    source: "soughed/jee-main-questions",
    licence: "CC-BY-4.0",
    sourceUrl: "https://huggingface.co/datasets/soughed/jee-main-questions",
    trust: "community",
  };
  if (r.question_type === "numerical") {
    const a = String(r.numerical_answer ?? "").trim();
    return /^-?\d+(\.\d+)?$/.test(a) ? { ...base, type: "numerical", answer: a } : null;
  }
  if (r.question_type !== "single_correct") return null;
  return mcq(base, [r.option_1, r.option_2, r.option_3, r.option_4], Number(r.correct_option) - 1);
}

/** CK0607/2025-Jee-Mains-Question (Apache-2.0): CSV, maths, options inline in the question text as "(1) ..". */
export function fromCk(r) {
  const text = clean(r["Question Text"]);
  const m = text.split(/\n\s*\(1\)/);
  if (m.length !== 2) return null;
  const stem = clean(m[0]);
  const parts = ("(1)" + m[1]).split(/\n\s*\((?=[234]\))/).map((p) => clean(p.replace(/^\(?[1-4]\)\s*/, "")));
  const shift = clean(r["Shift Name"]);
  const base = {
    id: `pyq-ck25-${String(r.unique_id).slice(0, 8)}`,
    exam: ["jee"],
    subject: "maths",
    unitId: "pyq",
    topic: `${shift.replace(/\s*\(/, " (")}`,
    difficulty: 2,
    question: stem,
    solution: "",
    source: "CK0607/2025-Jee-Mains-Question",
    licence: "Apache-2.0",
    sourceUrl: "https://huggingface.co/datasets/CK0607/2025-Jee-Mains-Question",
    trust: "community",
  };
  if (!usableText(stem) || stem.length < 20) return null;
  return mcq(base, parts, Number(r["Correct Option"]) - 1);
}

/** dipikakhullar/neet (card: MIT; rows say "fair use", from shiksha.com): English NEET-UG papers 2016-2024, 0-based answers. */
export function fromNeet(r) {
  const subject = SUBJECT[String(r.category_en ?? "").toLowerCase()];
  const year = /NEET_(\d{4})/.exec(r.file_name ?? "")?.[1];
  const fix = (s) => clean(String(s ?? ""));
  const question = fix(r.question);
  if (!subject || !year || r.image_png || r.image_information || question.length < 20 || !usableText(question)) return null;
  if (subject !== "biology" && /[\\$]/.test(fix((r.options ?? []).join(" ")))) return null; // OCR-damaged formulae in options
  const base = {
    id: `pyq-neet${year}-${subject.slice(0, 3)}-${r.original_question_num}`,
    exam: ["neet"],
    subject,
    unitId: "pyq",
    topic: `NEET-UG ${year}`,
    difficulty: 2,
    question,
    solution: "",
    source: "dipikakhullar/neet",
    licence: "MIT (dataset card); rows tagged fair use, papers (c) NTA",
    sourceUrl: "https://huggingface.co/datasets/dipikakhullar/neet",
    trust: "community",
  };
  return mcq(base, (r.options ?? []).map(fix), Number(r.answer));
}
