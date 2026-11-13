// Step 1: REST TTS (wav, 24k) of every bench sentence = REST latency data AND the STT test clips (11 calls).
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GNANI, GNANI_KEY, OUT, now, sleep, ttsBody, fmt } from "./common.mjs";
import { SENTENCES } from "./sentences.mjs";

const rows = [];
for (const s of SENTENCES) {
  const t0 = now();
  const res = await fetch(`${GNANI}/api/v1/tts/inference`, { method: "POST", headers: { "X-API-Key-ID": GNANI_KEY, "Content-Type": "application/json" }, body: JSON.stringify(ttsBody(s.text, s.lang, "wav")) });
  const ttfb = now() - t0;
  const buf = Buffer.from(await res.arrayBuffer());
  const total = now() - t0;
  if (!res.ok) { console.log(s.id, "FAIL", res.status, buf.toString().slice(0, 120)); await sleep(1500); continue; }
  await writeFile(join(OUT, `${s.id}.wav24.wav`), buf);
  rows.push({ id: s.id, chars: s.text.length, ttfb, total, bytes: buf.length });
  console.log(s.id, s.text.length + "ch", "ttfb", fmt(ttfb), "total", fmt(total), buf.length + "B");
  await sleep(300);
}
await writeFile(join(OUT, "tts-rest.json"), JSON.stringify(rows, null, 1));
