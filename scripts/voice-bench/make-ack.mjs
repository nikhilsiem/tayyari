// Generate the instant-acknowledgement clips ONCE with Gnani TTS (21 calls) and write them to
// public/audio/ack/<lang>/<n>.mp3 (committed, ~5-9 KB each). Skips files that exist; --force regenerates.
// Run: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node --no-warnings --env-file=.env scripts/voice-bench/make-ack.mjs [--force]
// Needs GNANI_API_KEY and ffmpeg (trims leading/trailing silence so the clip starts the instant it plays).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GNANI, GNANI_KEY, VOICE, sleep } from "./common.mjs";

// Short, neutral "I heard you, thinking" lines in each language's own script. Neutral on purpose: they play after ANY
// student turn (a question, an answer, "ok"), so no "good question!". Vigya is a woman: feminine verb forms.
export const ACKS = {
  hi: { code: "hi-IN", lines: ["हम्म, ठीक है।", "अच्छा, देखते हैं।", "हाँ, समझ गई।"] },
  en: { code: "en-IN", lines: ["Hmm, okay.", "Alright, let's see.", "Yes, I see."] },
  ta: { code: "ta-IN", lines: ["ம்ம், சரி.", "சரி, பார்க்கலாம்.", "ஆமாம், புரிகிறது."] },
  te: { code: "te-IN", lines: ["హమ్, సరే.", "సరే, చూద్దాం.", "అవును, అర్థమైంది."] },
  mr: { code: "mr-IN", lines: ["हम्म, ठीक आहे.", "बरं, बघूया.", "हो, समजलं."] },
  bn: { code: "bn-IN", lines: ["হুম, ঠিক আছে।", "আচ্ছা, দেখা যাক।", "হ্যাঁ, বুঝেছি।"] },
  kn: { code: "kn-IN", lines: ["ಹ್ಮ್, ಸರಿ.", "ಸರಿ, ನೋಡೋಣ.", "ಹೌದು, ಅರ್ಥವಾಯಿತು."] },
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "audio", "ack");
const force = process.argv.includes("--force");
if (!GNANI_KEY) throw new Error("GNANI_API_KEY is not set");
const speed = Number(process.env.GNANI_TTS_SPEED) || 1.05;
let calls = 0;
for (const [lang, { code, lines }] of Object.entries(ACKS)) {
  mkdirSync(join(root, lang), { recursive: true });
  for (let i = 0; i < lines.length; i++) {
    const file = join(root, lang, `${i + 1}.mp3`);
    if (existsSync(file) && !force) continue;
    let res;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await fetch(`${GNANI}/api/v1/tts/inference`, {
        method: "POST",
        headers: { "X-API-Key-ID": GNANI_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: lines[i], voice: VOICE, model: "timbre-v3.0", language: code, speed,
          audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "mp3", bitrate: "64k" },
        }),
      });
      calls++;
      if (res.status !== 429) break;
      await sleep(1500);
    }
    if (!res.ok) throw new Error(`${lang}/${i + 1}: ${res.status}`);
    const tmp = file + ".raw.mp3";
    writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
    try {
      // trim leading and trailing silence, keep a 60 ms tail
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", tmp, "-af", "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_silence=0.06,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse", "-ar", "24000", "-ac", "1", "-b:a", "64k", file]);
      rmSync(tmp);
    } catch {
      writeFileSync(file, readFileSync(tmp)); // no ffmpeg: keep the raw clip
      rmSync(tmp);
    }
    console.log(`${lang}/${i + 1}.mp3  ${JSON.stringify(lines[i])}  ${readFileSync(file).length} B`);
    await sleep(300);
  }
}
console.log(`done, ${calls} Gnani calls`);
