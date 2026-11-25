// A stand-in for Gnani's realtime STT (wss://api.vachana.ai/stt/v3/stream) for local end-to-end tests.
//   GNANI_MOCK_PORT=3721 node dev/mock-gnani-stream.mjs
// Behaves like the documented protocol: auth + options as upgrade headers; binary PCM16 frames of EXACTLY 1024 bytes;
// it runs a simple energy VAD and sends `connected`, `speech_start`, `processing`, `transcript`. Canned transcripts rotate
// through GNANI_MOCK_TEXTS (JSON array). GET /stats reports what it saw (frames, wrong-sized frames, headers).
import http from "node:http";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.GNANI_MOCK_PORT ?? 3721);
const TEXTS = JSON.parse(process.env.GNANI_MOCK_TEXTS ?? '["Explain the relation between force and","momentum for me?"]');
const stats = { sessions: 0, frames: 0, wrongSize: 0, segments: 0, headers: null, noKey: 0 };

const server = http.createServer((req, res) => {
  if (req.url === "/stats") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(stats));
  }
  res.writeHead(404).end();
});
const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  if (!req.headers["x-api-key-id"]) {
    stats.noKey++;
    socket.write("HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
    return socket.destroy();
  }
  wss.handleUpgrade(req, socket, head, (ws) => session(ws, req));
});

function session(ws, req) {
  stats.sessions++;
  const h = req.headers;
  stats.headers = { language_code: h.language_code, model: h.model, format: h.format, "x-sample-rate": h["x-sample-rate"], "x-min-silence-ms": h["x-min-silence-ms"] };
  const minSilenceMs = Number(h["x-min-silence-ms"] ?? 500);
  const frameMs = 32;
  let speaking = false;
  let voiced = 0;
  let silent = 0;
  let idx = 0;
  ws.send(JSON.stringify({ type: "connected", message: "STT service ready", config: { sample_rate: 16000, chunk_size: 512, language_code: h.language_code } }));
  ws.on("message", (data, isBinary) => {
    if (!isBinary) return;
    stats.frames++;
    if (data.length !== 1024) return void stats.wrongSize++;
    let sum = 0;
    for (let i = 0; i < 1024; i += 2) {
      const v = data.readInt16LE(i);
      sum += v * v;
    }
    const rms = Math.sqrt(sum / 512);
    if (rms > 250) {
      voiced++;
      silent = 0;
      if (!speaking && voiced >= 3) {
        speaking = true;
        ws.send(JSON.stringify({ type: "speech_start", utterance_id: `u${idx + 1}` }));
      }
    } else if (speaking) {
      silent += frameMs;
      if (silent >= minSilenceMs) {
        speaking = false;
        voiced = 0;
        silent = 0;
        const text = TEXTS[idx % TEXTS.length];
        idx++;
        stats.segments++;
        ws.send(JSON.stringify({ type: "processing", timestamp: new Date().toISOString() }));
        setTimeout(() => ws.readyState === 1 && ws.send(JSON.stringify({ type: "transcript", text, detected_language_code: "en-IN", segment_index: idx, is_final: true, latency: 300 })), 300);
      }
    } else voiced = 0;
  });
}
server.listen(PORT, () => console.log(`mock gnani stream on :${PORT}`));
