// Step 3: STT accuracy and latency. Gnani prisma-v3.0 vs Groq whisper-large-v3-turbo / whisper-large-v3.
// Clips come from tts-rest.mjs (+ ffmpeg variants in out/: .clean.wav, .noisy.wav (~11 dB SNR pink noise), .phone.mp3 (8 kHz 16 kbps)).
// Gnani: all clean clips + 4 noisy (call budget); Groq: every clip and variant, paced for its 20 req/min limit.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GNANI, GNANI_KEY, GROQ_BASE, GROQ_KEY, OUT, now, sleep, median, overlap } from "./common.mjs";
import { SENTENCES } from "./sentences.mjs";

const only = process.argv[2]; // "gnani" | "groq" | undefined
const GNANI_NOISY = new Set(["hi3", "ta3", "te3", "hg1"]);
const gnaniLang = (l) => (l === "hi-IN" ? "hi-IN,en-IN" : l);
const gnaniFmt = (l) => (l === "hi-IN" ? "codemix" : "transcribe");
const short = (l) => l.slice(0, 2);

async function gnani(s, file, mime) {
  const form = new FormData();
  form.append("audio_file", new Blob([await readFile(join(OUT, file))], { type: mime }), file);
  form.append("language_code", gnaniLang(s.lang));
  form.append("model", "prisma-v3.0");
  form.append("format", gnaniFmt(s.lang));
  const t0 = now();
  const res = await fetch(`${GNANI}/stt/v3`, { method: "POST", headers: { "X-API-Key-ID": GNANI_KEY }, body: form });
  const ms = now() - t0;
  if (!res.ok) return { ms, err: res.status + " " + (await res.text()).slice(0, 80) };
  const j = await res.json();
  return { ms, text: (j.transcript ?? "").trim() };
}

async function groq(model, s, file, mime) {
  const form = new FormData();
  form.append("file", new Blob([await readFile(join(OUT, file))], { type: mime }), file);
  form.append("model", model);
  form.append("language", short(s.lang));
  form.append("response_format", "json");
  form.append("temperature", "0");
  const t0 = now();
  const res = await fetch(`${GROQ_BASE}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${GROQ_KEY}` }, body: form });
  const ms = now() - t0;
  if (!res.ok) return { ms, err: res.status + " " + (await res.text()).slice(0, 100) };
  const j = await res.json();
  return { ms, text: (j.text ?? "").trim() };
}

const VARIANTS = [["clean", "clean.wav", "audio/wav"], ["noisy", "noisy.wav", "audio/wav"], ["phone", "phone.mp3", "audio/mpeg"]];
const rows = [];
for (const s of SENTENCES) {
  for (const [vname, suffix, mime] of VARIANTS) {
    const file = `${s.id}.${suffix}`;
    const jobs = [];
    if (only !== "groq" && (vname === "clean" || (vname === "noisy" && GNANI_NOISY.has(s.id)))) jobs.push(["gnani", () => gnani(s, file, mime)]);
    if (only !== "gnani") {
      jobs.push(["groq-turbo", () => groq("whisper-large-v3-turbo", s, file, mime)]);
      jobs.push(["groq-v3", () => groq("whisper-large-v3", s, file, mime)]);
    }
    for (const [engine, fn] of jobs) {
      let r = await fn();
      if (r.err && /^429/.test(r.err)) { await sleep(8000); r = await fn(); }
      const score = r.text !== undefined ? overlap(s.text, r.text) : NaN;
      rows.push({ id: s.id, lang: s.lang, variant: vname, engine, ms: Math.round(r.ms), score, text: r.text, err: r.err });
      console.log(s.id, vname.padEnd(5), engine.padEnd(10), String(Math.round(r.ms)).padStart(5) + "ms", Number.isFinite(score) ? score.toFixed(2) : r.err);
      await sleep(engine === "gnani" ? 300 : 3000);
    }
  }
}
await writeFile(join(OUT, `stt-${only ?? "all"}.json`), JSON.stringify(rows, null, 1));
// Summary
const key = (r) => `${r.engine}|${r.variant}|${r.lang === "hi-IN" && r.id.startsWith("hg") ? "hinglish" : r.lang}`;
const g = new Map();
for (const r of rows) { if (r.err) continue; const k = key(r); (g.get(k) ?? g.set(k, []).get(k)).push(r); }
console.log("\nengine | variant | lang | n | median ms | mean overlap");
for (const [k, v] of [...g].sort()) console.log(k.split("|").join(" | "), "|", v.length, "|", Math.round(median(v.map((x) => x.ms))), "|", (v.reduce((a, x) => a + x.score, 0) / v.length).toFixed(2));
