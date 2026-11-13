// Step 2: Gnani TTS REST(mp3) vs SSE vs WebSocket: time to first audio and total, plus one-request-limit probes.
// ~20 Gnani calls. Needs the `ws` package (present in node_modules) and, in the sandbox, an HTTP CONNECT tunnel.
import http from "node:http";
import tls from "node:tls";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import WebSocket from "ws";
import { GNANI, GNANI_KEY, OUT, now, sleep, ttsBody, fmt } from "./common.mjs";
import { SENTENCES } from "./sentences.mjs";

const S = Object.fromEntries(SENTENCES.map((s) => [s.id, s]));
const H = { "X-API-Key-ID": GNANI_KEY, "Content-Type": "application/json" };
const RAW = { container: "raw", encoding: "linear_pcm" };

async function rest(s, container = "mp3") {
  const t0 = now();
  const res = await fetch(`${GNANI}/api/v1/tts/inference`, { method: "POST", headers: H, body: JSON.stringify(ttsBody(s.text, s.lang, container)) });
  const ttfb = now() - t0;
  const buf = Buffer.from(await res.arrayBuffer());
  return { kind: `rest-${container}`, status: res.status, firstAudio: ttfb, total: now() - t0, bytes: buf.length };
}

async function sse(s, container = "raw") {
  const t0 = now();
  const extra = container === "raw" ? RAW : {};
  const res = await fetch(`${GNANI}/api/v1/tts/sse`, { method: "POST", headers: H, body: JSON.stringify(ttsBody(s.text, s.lang, container, extra)) });
  const headers = now() - t0;
  if (!res.ok) { const b = (await res.text()).slice(0, 100); return { kind: `sse-${container}`, status: res.status, err: b, total: now() - t0 }; }
  const dec = new TextDecoder();
  let first = NaN, bytes = 0, chunks = 0, buf = "";
  const pieces = [];
  for await (const part of res.body) {
    buf += dec.decode(part, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const ev = buf.slice(0, i); buf = buf.slice(i + 2);
      const d = ev.split("\n").find((l) => l.startsWith("data:"));
      if (!d) continue;
      try {
        const j = JSON.parse(d.slice(5));
        if (j.audio) { if (!Number.isFinite(first)) first = now() - t0; const b = Buffer.from(j.audio, "base64"); bytes += b.length; chunks++; pieces.push(b); }
      } catch {}
    }
  }
  return { kind: `sse-${container}`, status: res.status, headers, firstAudio: first, total: now() - t0, bytes, chunks, pieces };
}

function tunnel() {
  const p = new URL(process.env.HTTPS_PROXY || process.env.https_proxy || "");
  if (!p.hostname) return undefined;
  const agent = new (class extends (await_import()) {})();
  return agent;
}
function await_import() { return (globalThis.__Agent ??= null) || Object.getPrototypeOf(new (https().Agent)()).constructor; }
function https() { return globalThis.__https; }
import * as httpsMod from "node:https";
globalThis.__https = httpsMod;

class ProxyAgent extends httpsMod.Agent {
  createConnection(opts, cb) {
    const p = new URL(process.env.HTTPS_PROXY);
    const req = http.request({ host: p.hostname, port: p.port, method: "CONNECT", path: `${opts.host}:${opts.port || 443}`, headers: { Host: `${opts.host}:${opts.port || 443}` } });
    req.on("connect", (res, socket) => {
      if (res.statusCode !== 200) return cb(new Error("proxy CONNECT " + res.statusCode));
      cb(null, tls.connect({ socket, servername: opts.host }));
    });
    req.on("error", cb);
    req.end();
  }
}

function ws(s, label = "ws-raw") {
  return new Promise((resolve) => {
    const t0 = now();
    let first = NaN, bytes = 0, chunks = 0, open = NaN;
    const sock = new WebSocket("wss://api.vachana.ai/api/v1/tts", { headers: { "X-API-Key-ID": GNANI_KEY }, agent: process.env.HTTPS_PROXY ? new ProxyAgent() : undefined });
    const done = (extra = {}) => { try { sock.close(); } catch {} resolve({ kind: label, open, firstAudio: first, total: now() - t0, bytes, chunks, ...extra }); };
    const timer = setTimeout(() => done({ err: "timeout" }), 20000);
    sock.on("open", () => { open = now() - t0; sock.send(JSON.stringify(ttsBody(s.text, s.lang, "raw", RAW))); });
    sock.on("message", (data) => {
      let m; try { m = JSON.parse(data.toString()); } catch { return; }
      if (m.type === "audio" && m.data?.audio) { if (!Number.isFinite(first)) first = now() - t0; bytes += Buffer.from(m.data.audio, "base64").length; chunks++; }
      else if (m.type === "complete") { clearTimeout(timer); done(); }
      else if (m.type === "error") { clearTimeout(timer); done({ err: String(m.message).slice(0, 100) }); }
    });
    sock.on("unexpected-response", (_r, res) => { clearTimeout(timer); done({ err: "http " + res.statusCode }); });
    sock.on("error", (e) => { clearTimeout(timer); done({ err: String(e.message).slice(0, 100) }); });
  });
}

const show = (id, r) => { const { pieces, ...x } = r; console.log(id.padEnd(4), JSON.stringify(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === "number" && v > 50 && k !== "bytes" && k !== "chunks" && k !== "status" ? +(v / 1000).toFixed(2) : v])))); };
const results = [];
const run = async (id, fn) => { const r = await fn(); results.push({ id, ...r, pieces: undefined }); show(id, r); await sleep(400); return r; };

// Sequential latency comparison (interleaved to share network conditions).
for (const id of ["hi1", "hi3", "ta3", "te1"]) {
  await run(id, () => rest(S[id], "mp3"));
  const r = await run(id, () => sse(S[id], "raw"));
  if (id === "hi1" && r.pieces) await writeFile(join(OUT, "sse-hi1.pcm"), Buffer.concat(r.pieces));
  await run(id, () => ws(S[id]));
}
await run("hi3", () => sse(S.hi3, "mp3"));
await run("ta3", () => sse(S.ta3, "mp3"));
await run("hi3", () => rest(S.hi3, "wav"));
await run("te1", () => rest(S.te1, "wav"));

// One-request limit probes.
console.log("--- parallel probes");
const par = await Promise.all([sse(S.hi1), sse(S.ta1)]);
par.forEach((r, i) => show("par-sse" + i, r));
await sleep(1500);
const par2 = await Promise.all([ws(S.hi1), ws(S.ta1)]);
par2.forEach((r, i) => show("par-ws" + i, r));
await sleep(1500);
// Realistic: sentence 2 requested (REST) while sentence 1 is still streaming over SSE.
const a = sse(S.hi3);
await sleep(700);
const b = rest(S.te1, "mp3");
const [ra, rb] = await Promise.all([a, b]);
show("overlap-sse", ra); show("overlap-rest", rb);
await writeFile(join(OUT, "tts-stream.json"), JSON.stringify(results, null, 1));
