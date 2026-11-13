// End-to-end voice latency in headless Chromium against a local Next server in free mode (voice-test page).
// The real parts: Next routes, Groq chat (and Groq Whisper when STT_PROVIDER=auto), the browser VAD/session/audio code.
// The simulated part: Gnani, via mock-gnani.mjs with the latencies measured by tts-stream.mjs / stt-bench.mjs
// (so no vendor calls are spent). Usage: node e2e.mjs <appDir> <runsPerConfig> ; appDir = a built copy of the repo.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { OUT, sleep, median } from "./common.mjs";

const require = createRequire("/opt/node-tools/node_modules/playwright/");
const { chromium } = require("playwright");
const appDir = process.argv[2];
const runs = Number(process.argv[3] ?? 3);
const E2E = join(OUT, "e2e");
mkdirSync(E2E, { recursive: true });

const CONFIGS = [
  { name: "before (REST TTS, no ack, Gnani STT)", env: { GNANI_TTS_MODE: "rest", STT_PROVIDER: "gnani" }, noAck: true },
  { name: "after-1 (SSE TTS + ack, Gnani STT)", env: { GNANI_TTS_MODE: "sse", STT_PROVIDER: "gnani" }, noAck: false },
  { name: "after-2 (SSE + ack + Groq Whisper STT)", env: { GNANI_TTS_MODE: "sse", STT_PROVIDER: "auto" }, noAck: false },
];
const only = process.env.E2E_ONLY ? process.env.E2E_ONLY.split(",").map(Number) : null;

const kids = [];
const spawnQuiet = (cmd, args, opts) => {
  const c = spawn(cmd, args, { stdio: "ignore", ...opts });
  kids.push(c);
  return c;
};
const waitFor = async (url) => { for (let i = 0; i < 60; i++) { try { if ((await fetch(url)).status < 500) return; } catch {} await sleep(500); } throw new Error("not up: " + url); };

const mock = spawnQuiet("node", [join(OUT, "mock-gnani.mjs").replace("/out/", "/"), "4350"], { env: { ...process.env, MOCK_AUDIO: join(E2E, "mock.mp3") } });
await sleep(500);
const rows = [];
try {
  for (const [ci, cfg] of CONFIGS.entries()) {
    if (only && !only.includes(ci)) continue;
    const server = spawnQuiet(join(appDir, "node_modules/.bin/next"), ["start", "-p", "4200"], {
      cwd: appDir,
      env: { ...process.env, AI_PROVIDER: "free", VOICE_TEST_PAGE: "1", SARVAM_API_KEY: "", GNANI_API_KEY: "mock-key", GNANI_BASE_URL: "http://127.0.0.1:4350", ...cfg.env },
    });
    await waitFor("http://127.0.0.1:4200/api/config");
    for (let r = 0; r < runs; r++) {
      const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${join(E2E, "mic.wav")}`, "--autoplay-policy=no-user-gesture-required"] });
      const ctx = await browser.newContext({ permissions: ["microphone"] });
      const page = await ctx.newPage();
      if (cfg.noAck) await page.route("**/audio/ack/**", (route) => route.abort());
      await page.goto("http://127.0.0.1:4200/voice-test");
      await page.click("#start");
      const t0 = Date.now();
      let lat = null;
      while (Date.now() - t0 < 30000 && !lat) {
        await sleep(300);
        // The test page records a turn's latency on the NEXT state change: once real audio is playing, interrupt.
        const speaking = await page.evaluate(() => window.__voice?.log?.some((l) => l.kind === "state" && l.value === "speaking") ?? false).catch(() => false);
        if (speaking) {
          await sleep(600);
          await page.evaluate(() => window.__voice?.session?.interrupt()).catch(() => {});
          await sleep(300);
        }
        lat = await page.evaluate(() => window.__voice?.latencies?.[0] ?? null).catch(() => null);
      }
      const log = await page.evaluate(() => window.__voice?.log?.filter((l) => l.kind === "state").map((l) => l.t + " " + l.value) ?? []).catch(() => []);
      await browser.close();
      const row = { cfg: cfg.name, run: r + 1, ok: !!lat, ...(lat ? { wait: lat.vadHangoverMs, stt: lat.sttMs, llm: lat.llmFirstSentenceMs, tts: lat.ttsFirstAudioMs, real: lat.totalFromSpeechEndMs, ack: lat.ackMs, perceived: lat.perceivedMs } : {}), states: log.join(" | ") };
      rows.push(row);
      console.log(JSON.stringify(row));
      await sleep(15000); // Groq tokens/minute
    }
    server.kill();
    await sleep(1000);
  }
} finally {
  kids.forEach((k) => k.kill());
}
writeFileSync(join(E2E, "e2e.json"), JSON.stringify(rows, null, 1));
console.log("\nconfig | n | end-of-speech wait | STT | LLM 1st sentence | TTS 1st audio | real total | ack at | PERCEIVED (median ms)");
for (const cfg of CONFIGS) {
  const v = rows.filter((x) => x.cfg === cfg.name && x.ok);
  if (!v.length) continue;
  const m = (k) => Math.round(median(v.map((x) => x[k]).filter((x) => x !== undefined)));
  console.log(cfg.name, "|", v.length, "|", m("wait"), "|", m("stt"), "|", m("llm"), "|", m("tts"), "|", m("real"), "|", Number.isFinite(m("ack")) ? m("ack") : "-", "|", m("perceived"));
}
