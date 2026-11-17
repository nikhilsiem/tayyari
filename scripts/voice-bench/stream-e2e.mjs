// End-to-end check of streaming STT + turn-taking with NO vendor credits: a fake microphone speaks, pauses
// mid-sentence, and speaks again; the speech/chat/TTS vendor endpoints are stubbed in the browser.
//
//   1. node services/voice-relay/dev/mock-gnani-stream.mjs                      (fake Gnani realtime STT, :3721)
//   2. STT_PROVIDER=gnani GNANI_API_KEY=x VOICE_RELAY_SECRET=dev-secret GNANI_STT_UPSTREAM_URL=ws://127.0.0.1:3721 \
//        TRUST_PROXY=0 PORT=3710 node services/voice-relay/src/server.mjs       (the real relay)
//   3. NEXT_PUBLIC_STREAMING_STT=1 npm run build && \
//        VOICE_RELAY_SECRET=dev-secret VOICE_RELAY_URL=ws://127.0.0.1:3710 npx next start -p 3111
//   4. node scripts/voice-bench/stream-e2e.mjs            (PAUSE_S=1.1 by default; BASE=http://localhost:3111)
//
// Prints a timeline and exits non-zero unless: exactly one chat request, with the two halves merged, no REST /api/stt
// fallback, and no acknowledgement clip during the pause. Needs Playwright and ffmpeg (for a silent mp3 stub).
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright"); // CommonJS lookup also honours a global NODE_PATH

const BASE = process.env.BASE ?? "http://localhost:3111";
const PAUSE_S = Number(process.env.PAUSE_S ?? 1.1);
const SR = 16000;
const dir = mkdtempSync(join(tmpdir(), "stream-e2e-"));

function voiced(sec) {
  const out = new Int16Array(Math.floor(sec * SR));
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f0 = 130 + 20 * Math.sin(2 * Math.PI * 0.7 * t);
    let v = 0;
    for (let k = 1; k < 12; k++) v += Math.sin(2 * Math.PI * f0 * k * t) / k ** 0.8;
    out[i] = Math.round(32767 * 0.16 * (v / 3) * (0.55 + 0.45 * Math.abs(Math.sin(2 * Math.PI * 3.2 * t))));
  }
  return out;
}
const quiet = (sec) => new Int16Array(Math.floor(sec * SR));
function wav(parts) {
  const n = parts.reduce((a, p) => a + p.length, 0);
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  let o = 44;
  for (const p of parts) for (const s of p) { b.writeInt16LE(s, o); o += 2; }
  return b;
}
const micFile = join(dir, "speech.wav");
writeFileSync(micFile, wav([quiet(0.6), voiced(1.6), quiet(PAUSE_S), voiced(1.4), quiet(9)]));
const mp3 = join(dir, "silent.mp3");
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.4", "-q:a", "9", mp3]);

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${micFile}`, "--autoplay-policy=no-user-gesture-required"] });
setTimeout(() => process.exit(2), 70_000);
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"] });
const page = await ctx.newPage();
const t0 = { v: 0 };
const at = () => Date.now() - t0.v;
const log = [];
const chats = [];
let restStt = 0;
await page.route("**/api/config", (r) => r.fulfill({ json: { serverLLM: true, serverSTT: true, serverTTS: true, vision: false } }));
await page.route("**/api/pilot/me", (r) => r.fulfill({ json: { pilot: false } }));
await page.route("**/api/stt", (r) => { restStt++; log.push([at(), "REST /api/stt used (fallback)"]); r.fulfill({ json: { text: "x", language: "en-IN" } }); });
await page.route("**/api/chat", (r) => {
  const body = JSON.parse(r.request().postData() || "{}");
  const last = body.messages?.at(-1)?.content;
  chats.push(last);
  log.push([at(), `CHAT request: ${JSON.stringify(last)}`]);
  r.fulfill({ status: 200, headers: { "content-type": "text/plain; charset=utf-8" }, body: "Sure, force is the rate of change of momentum. Does that make sense?\n<<NOTES>>\n" });
});
await page.route("**/api/tts/stream**", (r) => r.fulfill({ status: 200, headers: { "content-type": "audio/mpeg" }, body: readFileSync(mp3) }));
await page.addInitScript(() => {
  localStorage.setItem("tayyari.profile", JSON.stringify({ name: "A", klass: "12", exam: "neet", under18: false, guardianConsent: true, consentAt: "2026-11-17" }));
  localStorage.setItem("tayyari.flag.primerSeen", "1");
  const o = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { (window.__acks ||= []).push(Date.now()); return o.apply(this, a); };
});
await page.goto(`${BASE}/live`, { waitUntil: "load" });
await page.waitForTimeout(1200);
t0.v = Date.now();
await page.getByRole("button", { name: /Start talking/ }).click();
await page.waitForTimeout(9500);
const acks = await page.evaluate(() => window.__acks ?? []);
log.sort((a, b) => a[0] - b[0]);
for (const [t, m] of log) console.log(String(t).padStart(6), m);
console.log("acknowledgement clips played:", acks.length, "| REST fallbacks:", restStt, "| chat requests:", chats.length);
await browser.close();
const ok = chats.length === 1 && /force and momentum/i.test(chats[0] ?? "") && restStt === 0 && acks.length === 0;
console.log(ok ? "PASS: one merged turn over the streaming path, no ack during the pause, no REST fallback" : "FAIL");
process.exit(ok ? 0 : 1);
