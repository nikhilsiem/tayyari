// DEV TOOL, not part of the relay image: a local stand-in for the Sarvam endpoints the voice path uses, so
// the relay + browser can be tested end to end without credits or network. It imitates the behaviour we
// measured against the real API (Nov 2026):
//   realtime STT (ws /speech-to-text-realtime/ws): energy VAD, vad.speech_start after ~100 ms of voice,
//     vad.speech_end after `silence_duration_ms`, transcript.partial every ~200 ms, transcript.final 130 ms
//     after vad.speech_end; transcripts come from MOCK_STT_SCRIPT (one entry per utterance).
//   REST STT (POST /speech-to-text): answers after MOCK_REST_STT_MS (1200).
//   chat (POST /v1/chat/completions, /v2/...): SSE, first sentence after MOCK_LLM_FIRST_MS (500).
//   TTS stream (POST /text-to-speech/stream): first bytes after MOCK_TTS_FIRST_MS (480), then an MP3.
// Run: node dev/mock-sarvam.mjs   (MOCK_PORT=3720)
import http from "node:http";
import { readFileSync } from "node:fs";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.MOCK_PORT ?? 3720);
const RESTMS = Number(process.env.MOCK_REST_STT_MS ?? 1200);
const LLMMS = Number(process.env.MOCK_LLM_FIRST_MS ?? 500);
const TTSMS = Number(process.env.MOCK_TTS_FIRST_MS ?? 480);
const FINAL_AFTER_VAD_MS = Number(process.env.MOCK_FINAL_MS ?? 130);
const SCRIPT = JSON.parse(process.env.MOCK_STT_SCRIPT ?? JSON.stringify(["दीदी,", "न्यूटन का दूसरा नियम क्या होता है?", "थोड़ा आसान भाषा में समझाइए।"]));
const MP3 = readFileSync(new URL(process.env.MOCK_MP3 ?? "../../../vigya-hello.mp3", import.meta.url));
const REPLY = ["बिल्कुल, ज़रूर समझाती हूँ।", " न्यूटन का दूसरा नियम कहता है कि बल बराबर द्रव्यमान गुणा त्वरण होता है।", " चलो एक छोटा उदाहरण देखते हैं।"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => process.env.MOCK_QUIET || console.log("[mock-sarvam]", ...a);

const server = http.createServer(async (req, res) => {
  const url = req.url ?? "/";
  if (req.method === "GET") return void res.writeHead(404).end();
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (url.startsWith("/speech-to-text")) {
    await sleep(RESTMS);
    res.writeHead(200, { "Content-Type": "application/json" });
    return void res.end(JSON.stringify({ transcript: SCRIPT.join(" "), language_code: "hi-IN" }));
  }
  if (url.includes("/chat/completions")) {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    await sleep(LLMMS);
    for (const part of REPLY) {
      for (const w of part.match(/\S+\s*/g)) {
        if (res.destroyed) return;
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: w } }] })}\n\n`);
        await sleep(25);
      }
    }
    res.write("data: [DONE]\n\n");
    return void res.end();
  }
  if (url.startsWith("/text-to-speech/stream")) {
    await sleep(TTSMS);
    res.writeHead(200, { "Content-Type": "audio/mpeg" });
    for (let o = 0; o < MP3.length; o += 4096) {
      if (res.destroyed) return;
      res.write(MP3.subarray(o, o + 4096));
      await sleep(10);
    }
    return void res.end();
  }
  res.writeHead(404).end();
});

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname !== "/speech-to-text-realtime/ws") return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => realtime(ws, u.searchParams));
});

function realtime(ws, q) {
  const silenceMs = Number(q.get("silence_duration_ms") ?? 1000);
  let utt = -1;
  let state = "silence"; // silence | speech
  let voicedRun = 0;
  let silentRun = 0;
  let speechMs = 0;
  let pending = Buffer.alloc(0);
  let lastPartial = 0;
  const send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  send({ event: "session.begin", request_id: "mock", config: { model: q.get("model"), language_code: q.get("language_code"), mode: q.get("mode"), turn_detection: "vad", silence_duration_ms: silenceMs } });
  ws.on("message", (data) => {
    let m;
    try {
      m = JSON.parse(data.toString());
    } catch {
      return;
    }
    if (m.event === "ping") return send({ event: "pong" });
    if (m.event !== "audio_input") return;
    pending = Buffer.concat([pending, Buffer.from(m.audio, "base64")]);
    while (pending.length >= 640) {
      const f = pending.subarray(0, 640);
      pending = pending.subarray(640);
      let s = 0;
      for (let i = 0; i < 320; i++) {
        const v = f.readInt16LE(i * 2) / 32768;
        s += v * v;
      }
      const voiced = Math.sqrt(s / 320) > 0.01;
      if (state === "silence") {
        voicedRun = voiced ? voicedRun + 20 : 0;
        if (voicedRun >= 100) {
          state = "speech";
          utt++;
          speechMs = voicedRun;
          silentRun = 0;
          lastPartial = 0;
          send({ event: "vad.speech_start", utterance_idx: utt, confidence: 0.9 });
        }
      } else {
        speechMs += 20;
        if (voiced) silentRun = 0;
        else silentRun += 20;
        if (speechMs >= 600 && speechMs - lastPartial >= 200) {
          lastPartial = speechMs;
          const words = (SCRIPT[Math.min(utt, SCRIPT.length - 1)] ?? "").split(" ");
          send({ event: "transcript.partial", utterance_idx: utt, text: words.slice(0, Math.max(1, Math.min(words.length, Math.floor(speechMs / 400)))).join(" ") });
        }
        if (silentRun >= silenceMs) {
          state = "silence";
          voicedRun = 0;
          const idx = utt;
          send({ event: "vad.speech_end", utterance_idx: idx, confidence: 0.9 });
          setTimeout(() => send({ event: "transcript.final", utterance_idx: idx, text: SCRIPT[Math.min(idx, SCRIPT.length - 1)] ?? "" }), FINAL_AFTER_VAD_MS);
        }
      }
    }
  });
}

server.listen(PORT, "127.0.0.1", () => log("listening", PORT));
