// End-to-end check of POST /api/chat with the real cascade and the real Sarvam key (a handful of calls).
//   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
//     npx vite-node -c vitest.config.ts scripts/eval/e2e-chat.ts -- --env-file=.env   (key must be in the environment)
// Prints time to first byte, total time, router header and the shape of the reply, never the key.
import { POST } from "../../app/api/chat/route";

const HARD_EN =
  "A uniform solid sphere of mass 2 kg and radius 0.5 m rolls without slipping down a rough incline of angle 30 degrees, starting from rest, and a thin ring of the same mass and radius rolls down the same incline from the same height. Find the ratio of the time taken by the sphere to the time taken by the ring to reach the bottom, given that g = 10 m/s^2. One or more options may be correct.\n\n(A) 0.84\n\n(B) 0.93\n\n(C) 1.2\n\n(D) 1.4";
const CASES: { name: string; text: string; language: string }[] = [
  { name: "easy-hi", text: "Newton ka doosra niyam kya hai? Simple example ke saath batao.", language: "hi-IN" },
  { name: "hard-en", text: HARD_EN, language: "en-IN" },
  { name: "hard-hi", text: HARD_EN, language: "hi-IN" },
];
const only = process.env.E2E_ONLY;
for (const c of CASES) {
  if (only && c.name !== only) continue;
  const t0 = Date.now();
  const res = await POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "9.9.9.9" },
      body: JSON.stringify({ messages: [{ role: "user", content: c.text }], language: c.language, exam: "jee" }),
    }),
  );
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let text = "";
  let ttfb = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!ttfb) ttfb = (Date.now() - t0) / 1000;
    text += dec.decode(value, { stream: true });
  }
  const total = (Date.now() - t0) / 1000;
  const marker = text.split("<<SPEAK>>").length - 1;
  console.log(`\n=== ${c.name}: status ${res.status}, provider ${res.headers.get("X-Vigya-Provider")}, router ${res.headers.get("X-Vigya-Router")}, first byte ${ttfb.toFixed(1)}s, total ${total.toFixed(1)}s, ${text.length} chars, SPEAK markers ${marker}`);
  console.log(text.slice(0, 700).replace(/\n{2,}/g, "\n"));
  console.log("...");
  console.log(text.slice(-500).replace(/\n{2,}/g, "\n"));
}
