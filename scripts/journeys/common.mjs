// Shared helpers for the teacher and student journey scripts: argument parsing, a timed /api/chat call and a summary.
// lib/types.ts: a typed answer ends with <<SPEAK>> + a short spoken summary; a voice answer is the spoken text, then
// <<NOTES>> + brief on-screen notes.
const SPEAK = "<<SPEAK>>";
const NOTES = "<<NOTES>>";

/** --key value / --flag / repeated --key a --key b (collected into an array). */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      out._.push(a);
      continue;
    }
    const key = a.slice(2);
    const next = argv[i + 1];
    const val = next === undefined || next.startsWith("--") ? true : (i++, next);
    out[key] = out[key] === undefined ? val : [].concat(out[key], val);
  }
  return out;
}

export const list = (v) => (v === undefined || v === true ? [] : [].concat(v));

export function baseUrl(args) {
  return String(args.base ?? process.env.BRIGHTOR_BASE ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Stop early, with a clear message, when the app is not running at the base URL. */
export async function failIfDown(base) {
  try {
    const r = await fetch(`${base}/api/config`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json().catch(() => ({}));
  } catch (e) {
    console.error(`Cannot reach ${base} (${e.message}). Start the app (npm run dev) or pass --base <url>.`);
    process.exit(1);
  }
}

const SENTENCE_END = /[.?!।॥](\s|$)/;

/**
 * One student turn. Times what the student feels:
 *  - first:    first text of the answer (a typed chat starts showing here)
 *  - sentence: first full sentence (a voice call can start speaking here; the voice engine streams TTS per sentence)
 *  - total:    whole answer
 * Calls /api/warm first in voice mode, as the app does while the student is still speaking.
 */
export async function ask(base, opts) {
  // The AI provider can refuse with "too many requests" (llm_busy). The app then falls back to a slower on-device
  // model; here we wait and retry, and count it, because it is the biggest latency risk for a real student.
  let busy = 0;
  for (;;) {
    const r = await askOnce(base, opts);
    if (r.ok || r.error !== "llm_busy" || busy >= 3) return { ...r, busy };
    busy++;
    await new Promise((res) => setTimeout(res, 10_000 * busy));
  }
}

async function askOnce(base, { teacherId, student, messages, language = "en-IN", exam, mode = "voice", image }) {
  if (mode === "voice") await fetch(`${base}/api/warm`, { method: "POST" }).catch(() => {});
  const msgs = messages.map((m, i) => (i === messages.length - 1 && image ? { ...m, image } : m));
  const t0 = performance.now();
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-vigya-student": student },
    body: JSON.stringify({ messages: msgs, language, exam, mode, teacherId }),
  });
  const headers = performance.now() - t0;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, status: res.status, error: err.error ?? res.statusText, headers };
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = "";
  let first = 0;
  let sentence = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    const now = performance.now() - t0;
    if (!first && text.trim()) first = now;
    if (!sentence && SENTENCE_END.test(text)) sentence = now;
  }
  const total = performance.now() - t0;
  let [answer, spoken = ""] = text.split(SPEAK);
  if (mode === "voice") [spoken, answer = ""] = text.split(NOTES).map((x) => x.trim());
  let sources = [];
  try {
    sources = JSON.parse(decodeURIComponent(res.headers.get("X-Brightor-Sources") ?? "%5B%5D"));
  } catch {
    /* ignore */
  }
  return {
    ok: true,
    status: res.status,
    headers,
    first,
    sentence: sentence || total,
    total,
    answer: answer.trim(),
    spoken: spoken.trim(),
    provider: res.headers.get("X-Vigya-Provider"),
    model: res.headers.get("X-Vigya-Model"),
    teacher: res.headers.get("X-Brightor-Teacher"),
    grounding: res.headers.get("X-Brightor-Grounding"),
    sources,
  };
}

const ms = (v) => (v ? `${(v / 1000).toFixed(2)}s` : "-");
export { ms };

export const GROUNDING = {
  own: "from the teacher's own notes",
  syllabus: "from Brightor's syllabus notes",
  check: "not in the notes: flagged for the teacher to check",
};

export function printTurn(n, label, r) {
  if (!r.ok) {
    console.log(`  ${n}. ${label}\n     FAILED: HTTP ${r.status} ${r.error}`);
    return;
  }
  const src = r.sources.length ? `: ${r.sources.slice(0, 2).join("; ")}` : "";
  console.log(`  ${n}. ${label}`);
  if (r.busy) console.log(`     (the AI provider was busy: answered after ${r.busy} ${r.busy > 1 ? "retries" : "retry"}; times below are for the answer that went through)`);
  console.log(`     first text ${ms(r.first)} · first sentence ${ms(r.sentence)} · full answer ${ms(r.total)} · ${r.provider}`);
  console.log(`     ${GROUNDING[r.grounding] ?? r.grounding}${src}`);
  const preview = (r.spoken || r.answer).replace(/\s+/g, " ").slice(0, 220);
  console.log(`     "${preview}${preview.length === 220 ? "…" : ""}"`);
}

const pct = (xs, p) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

export function summary(results) {
  const ok = results.filter((r) => r.ok);
  const busy = results.filter((r) => r.busy).length;
  console.log(`\nLatency over ${ok.length} answers (${results.length - ok.length} failed):`);
  if (busy) console.log(`  ! The AI provider said "too many requests" on ${busy} of ${results.length} questions. In the app those fall back to a much slower on-device model: raise the provider's rate limit before a demo or a class.`);
  if (!ok.length) return;
  for (const [k, label] of [
    ["first", "first text      "],
    ["sentence", "first sentence  "],
    ["total", "full answer     "],
  ]) {
    const xs = ok.map((r) => r[k]);
    console.log(`  ${label} median ${ms(pct(xs, 50))}   p90 ${ms(pct(xs, 90))}   worst ${ms(Math.max(...xs))}`);
  }
  console.log("  In a voice call the student hears the tutor about 0.3-0.6 s after \"first sentence\" (speech synthesis).");
}
