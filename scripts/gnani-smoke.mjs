// Live check of Gnani speech: Hindi TTS -> save -> STT of that audio. Run: node --env-file=.env scripts/gnani-smoke.mjs [--tamil]
// Needs GNANI_API_KEY. Makes 2 calls (4 with --tamil). Never prints the key.
import { writeFile } from "node:fs/promises";

const KEY = process.env.GNANI_API_KEY?.trim();
if (!KEY) {
  console.error("GNANI_API_KEY is not set");
  process.exit(1);
}
const BASE = "https://api.vachana.ai";
const VOICE = process.env.GNANI_TTS_VOICE?.trim() || "Vasudha";

async function tts(text, language, file) {
  const t0 = performance.now();
  const res = await fetch(`${BASE}/api/v1/tts/inference`, {
    method: "POST",
    headers: { "X-API-Key-ID": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      text, voice: VOICE, model: "timbre-v3.0", language, speed: 1.1,
      audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "mp3" },
    }),
  });
  if (!res.ok) throw new Error(`tts ${language} ${res.status} ${(await res.text()).slice(0, 200)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(file, buf);
  console.log(`TTS ${language}: ${buf.length} bytes in ${((performance.now() - t0) / 1000).toFixed(2)} s -> ${file} (${res.headers.get("content-type")})`);
  return buf;
}

async function stt(buf, name, type, language) {
  const t0 = performance.now();
  const form = new FormData();
  form.append("audio_file", new Blob([buf], { type }), name);
  form.append("language_code", language);
  form.append("model", "prisma-v3.0");
  form.append("format", "codemix");
  const res = await fetch(`${BASE}/stt/v3`, { method: "POST", headers: { "X-API-Key-ID": KEY }, body: form });
  if (!res.ok) throw new Error(`stt ${res.status} ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  console.log(`STT ${language}: "${json.transcript}" in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
}

const hi = await tts("नमस्ते, मैं विज्ञा हूँ। आज हम न्यूटन का दूसरा नियम समझेंगे।", "hi-IN", "gnani-hello.mp3");
await stt(hi, "gnani-hello.mp3", "audio/mpeg", "hi-IN,en-IN");
if (process.argv.includes("--tamil")) {
  const ta = await tts("வணக்கம், நான் விக்யா. இன்று நியூட்டனின் இரண்டாம் விதியைப் பார்ப்போம்.", "ta-IN", "gnani-hello-ta.mp3");
  await stt(ta, "gnani-hello-ta.mp3", "audio/mpeg", "ta-IN");
}
