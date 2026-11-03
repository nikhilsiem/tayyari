// Stateless WebSocket relay: browser <-> Sarvam streaming STT (saaras:v3-realtime).
//
//   browser --wss://relay/stt?token=<HMAC>&lang=hi-IN--> relay --wss (Api-Subscription-Key header)--> Sarvam
//     binary frames: PCM16 little-endian, mono, 16 kHz  ->  {"event":"audio_input","audio":"<base64>"}
//     JSON text    : Sarvam's events, forwarded verbatim (vad.speech_start, transcript.partial, ...)
//
// The relay holds no state beyond the open sockets; the Sarvam key never leaves it. Browsers cannot set
// WebSocket headers and Sarvam issues no short-lived tokens, so the browser authenticates to the relay
// with an HMAC token minted by the Next app (/api/voice-token) and the relay authenticates to Sarvam.
import http from "node:http";
import { WebSocketServer } from "ws";
import { verifyVoiceToken } from "./token.mjs";

export const LANGUAGES = new Set(["en-IN", "hi-IN", "ta-IN", "te-IN", "mr-IN", "bn-IN", "kn-IN"]);
export const STT_BASE = "wss://api.sarvam.ai/speech-to-text-realtime/ws";
export const SAMPLE_RATE = 16000;
/** Control events a browser may send. Everything else is dropped. */
const CLIENT_EVENTS = new Set(["speech_start", "speech_end", "flush", "ping", "end"]);

/** Hindi students mix English terms; codemix keeps them in Latin script (same rule as lib/server/sarvam.ts sttMode). */
export const sttMode = (lang) => (lang === "hi-IN" ? "codemix" : "transcribe");

const num = (v, min, max, dflt) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : dflt;
};

/** Upstream URL for a session. `silenceMs` = how long Sarvam's VAD waits before ending an utterance. */
export function upstreamUrl({ base = STT_BASE, lang, model = "saaras:v3-realtime", streamType = "fast", silenceMs = 300 }) {
  const q = new URLSearchParams({
    language_code: lang,
    model,
    stream_type: streamType,
    mode: sttMode(lang),
    encoding: "linear16",
    sample_rate: String(SAMPLE_RATE),
    silence_duration_ms: String(silenceMs),
  });
  return `${base}?${q}`;
}

export function audioMessage(pcm) {
  return JSON.stringify({ event: "audio_input", audio: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength).toString("base64") });
}

export function envConfig(env = process.env) {
  return {
    secret: env.VOICE_RELAY_SECRET?.trim() || "",
    sarvamKey: env.SARVAM_API_KEY?.trim() || "",
    port: num(env.PORT, 1, 65535, 8080),
    allowedOrigins: (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    maxConnections: num(env.MAX_CONNECTIONS, 1, 10000, 300),
    maxPerIp: num(env.MAX_CONNECTIONS_PER_IP, 1, 100, 6),
    maxSessionMs: num(env.MAX_SESSION_MINUTES, 1, 180, 20) * 60_000,
    clientIdleMs: num(env.CLIENT_IDLE_SECONDS, 10, 600, 90) * 1000,
    silenceMs: num(env.STT_SILENCE_MS, 100, 2000, 300),
    streamType: env.STT_STREAM_TYPE === "balanced" ? "balanced" : "fast",
    model: env.STT_MODEL?.trim() || "saaras:v3-realtime",
    trustProxy: env.TRUST_PROXY !== "0",
    upstreamBase: env.STT_UPSTREAM_URL?.trim() || STT_BASE,
  };
}

/** Default upstream: Node's built-in WebSocket (undici), which accepts a `headers` option. */
function connectSarvam(url, key) {
  return new WebSocket(url, { headers: { "Api-Subscription-Key": key } });
}

const log = (o) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o }));

/**
 * Build the relay. Returns { server, close }. `connectUpstream(url, key)` is injectable for tests and
 * must return a WebSocket-like object (send/close/onopen/onmessage/onclose/onerror).
 */
export function createRelay(cfg, { connectUpstream = connectSarvam } = {}) {
  if (!cfg.secret) throw new Error("VOICE_RELAY_SECRET is required");
  if (!cfg.sarvamKey) throw new Error("SARVAM_API_KEY is required");
  let live = 0;
  const perIp = new Map();
  const stats = { accepted: 0, rejected: 0 };

  const server = http.createServer((req, res) => {
    if (req.url === "/healthz" || req.url === "/") {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: true, live }));
      return;
    }
    res.writeHead(404).end();
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  const ipOf = (req) => (cfg.trustProxy ? String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() : "") || req.socket.remoteAddress || "?";
  const reject = (socket, code, reason) => {
    stats.rejected++;
    socket.write(`HTTP/1.1 ${code} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    socket.destroy();
  };

  server.on("upgrade", (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url ?? "/", "http://relay");
    } catch {
      return reject(socket, 400, "Bad Request");
    }
    if (url.pathname !== "/stt") return reject(socket, 404, "Not Found");
    if (cfg.allowedOrigins.length && !cfg.allowedOrigins.includes(String(req.headers.origin ?? ""))) return reject(socket, 403, "Forbidden");
    const v = verifyVoiceToken(cfg.secret, url.searchParams.get("token"));
    if (!v.ok) return reject(socket, 401, "Unauthorized");
    const lang = url.searchParams.get("lang") ?? "";
    if (!LANGUAGES.has(lang)) return reject(socket, 400, "Bad Request");
    const ip = ipOf(req);
    if (live >= cfg.maxConnections || (perIp.get(ip) ?? 0) >= cfg.maxPerIp) return reject(socket, 429, "Too Many Requests");
    const silenceMs = num(url.searchParams.get("sil"), 100, 2000, cfg.silenceMs);
    wss.handleUpgrade(req, socket, head, (ws) => {
      live++;
      perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
      stats.accepted++;
      bridge(ws, { lang, silenceMs, ip });
    });
  });

  function bridge(client, { lang, silenceMs, ip }) {
    const t0 = Date.now();
    let audioBytes = 0;
    let closed = false;
    let ready = false;
    const queue = [];
    const upstream = connectUpstream(upstreamUrl({ base: cfg.upstreamBase, lang, model: cfg.model, streamType: cfg.streamType, silenceMs }), cfg.sarvamKey);

    const finish = (code, reason) => {
      if (closed) return;
      closed = true;
      clearInterval(keepAlive);
      clearTimeout(limit);
      clearTimeout(idle);
      live--;
      const n = (perIp.get(ip) ?? 1) - 1;
      if (n <= 0) perIp.delete(ip);
      else perIp.set(ip, n);
      try {
        upstream.close();
      } catch {}
      try {
        if (client.readyState === 1) client.close(code, String(reason ?? "").slice(0, 120));
      } catch {}
      log({ ev: "close", lang, ms: Date.now() - t0, audioS: +(audioBytes / (SAMPLE_RATE * 2)).toFixed(1), code, reason });
    };

    let idle = setTimeout(() => finish(4003, "idle"), cfg.clientIdleMs);
    const touch = () => {
      clearTimeout(idle);
      idle = setTimeout(() => finish(4003, "idle"), cfg.clientIdleMs);
    };
    const limit = setTimeout(() => finish(4002, "session_limit"), cfg.maxSessionMs);
    // Sarvam closes a session after 60 s without audio; a ping counts as activity.
    const keepAlive = setInterval(() => ready && safeSend(upstream, JSON.stringify({ event: "ping" })), 20_000);

    upstream.onopen = () => {
      ready = true;
      for (const m of queue.splice(0)) safeSend(upstream, m);
    };
    upstream.onmessage = (e) => {
      if (client.readyState !== 1) return;
      const data = typeof e.data === "string" ? e.data : Buffer.from(e.data).toString("utf8");
      client.send(data);
    };
    upstream.onerror = () => finish(4001, "upstream_error");
    upstream.onclose = (e) => finish(4001, `upstream_closed:${e?.code ?? ""}`);

    client.on("message", (data, isBinary) => {
      touch();
      if (isBinary) {
        const buf = Buffer.isBuffer(data) ? data : Buffer.concat(Array.isArray(data) ? data : [Buffer.from(data)]);
        if (buf.length === 0 || buf.length % 2 !== 0) return;
        audioBytes += buf.length;
        const msg = audioMessage(buf);
        if (ready) safeSend(upstream, msg);
        else if (queue.length < 200) queue.push(msg);
        return;
      }
      let m;
      try {
        m = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!m || !CLIENT_EVENTS.has(m.event)) return;
      if (m.event === "ping") {
        if (client.readyState === 1) client.send('{"event":"pong"}');
        return;
      }
      const msg = JSON.stringify({ event: m.event });
      if (ready) safeSend(upstream, msg);
      else if (queue.length < 200) queue.push(msg);
    });
    client.on("close", () => finish(1000, "client_closed"));
    client.on("error", () => finish(1011, "client_error"));
  }

  return {
    server,
    stats,
    get live() {
      return live;
    },
    close() {
      for (const c of wss.clients) c.close(1001, "shutdown");
      server.close();
    },
  };
}

function safeSend(ws, msg) {
  try {
    ws.send(msg);
  } catch {}
}
