// A local stand-in for Gnani with the latencies measured in scripts/voice-bench, for end-to-end pipeline tests that
// must not spend vendor calls. Enforces the one-active-request rule (429). Usage: node mock-gnani.mjs <port>
// Env: MOCK_STT_MS (1300), MOCK_AUDIO (mp3 file to return), MOCK_TEXT (transcript).
import http from "node:http";
import { readFileSync } from "node:fs";

const port = Number(process.argv[2] ?? 4350);
const STT_MS = Number(process.env.MOCK_STT_MS ?? 1300);
const audio = readFileSync(process.env.MOCK_AUDIO);
const TEXT = process.env.MOCK_TEXT ?? "ठीक है, चलो न्यूटन का दूसरा नियम देखते हैं।";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let active = 0;
const log = [];

const server = http.createServer(async (req, res) => {
  if (req.url === "/__log") return res.end(JSON.stringify(log));
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks);
  if (active > 0) {
    res.writeHead(429, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ detail: { error_code: "RATE_LIMITED", message: "Only 1 active request is allowed at a time." } }));
  }
  active++;
  const t0 = Date.now();
  try {
    if (req.url === "/stt/v3") {
      await sleep(STT_MS);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ transcript: TEXT, detected_language_code: "hi-IN" }));
    } else if (req.url === "/api/v1/tts/inference") {
      const { text } = JSON.parse(body.toString());
      await sleep(450 + 21 * text.length); // 33 chars ~1.1 s, 76 chars ~2.0 s (task measurements)
      res.writeHead(200, { "Content-Type": "audio/mpeg", "Content-Length": audio.length });
      res.end(audio);
    } else if (req.url === "/api/v1/tts/sse") {
      const { text } = JSON.parse(body.toString());
      await sleep(450); // first audio ~0.45 s (benchmark)
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(`event: start\ndata: ${JSON.stringify({ status: "streaming_started" })}\n\n`);
      const n = 12, per = Math.ceil(audio.length / n), total = 12 * text.length; // generation finishes ~1.2 s per 100 chars
      for (let i = 0; i < n; i++) {
        res.write(`event: chunk\ndata: ${JSON.stringify({ chunk_index: i + 1, audio: audio.subarray(i * per, (i + 1) * per).toString("base64"), is_final: false })}\n\n`);
        await sleep(total / n);
      }
      res.write(`event: complete\ndata: ${JSON.stringify({ chunk_index: n + 1, audio: "", is_final: true })}\n\n`);
      res.end();
    } else {
      res.writeHead(404);
      res.end();
    }
  } finally {
    log.push({ url: req.url, ms: Date.now() - t0 });
    active--;
  }
});
server.listen(port, "127.0.0.1", () => console.log("mock gnani on", port));
