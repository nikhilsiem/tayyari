#!/usr/bin/env node
// The demo's stand-in AI model: an OpenAI-compatible chat server on this machine that answers the demo's questions with
// prepared answers, written from Sharma Sir's notes (scripts/demo-teacher/jee-physics-notes.md). It lets the demo run
// end to end with no AI keys and no internet. Never used in production: `npm run demo` starts it, and only on localhost.
//
//   node scripts/demo/model.mjs [port]      (default 3911)
//
// Like a real model under the tutor's hints-first rule, a numerical gets a hint first and the worked answer only when
// the student asks for it ("Show me the full solution now."). Anything it has no prepared answer for gets an honest,
// short reply; the app itself decides what is held for the tutor.
import http from "node:http";

const port = Number(process.argv[2] || 3911);
const S = "<<SPEAK>>";

/** Prepared answers: [pattern on the student's last message, hint (or null for a concept question), full answer]. */
const ANSWERS = [
  [
    /20\s*m\/?s.*30|30.*20\s*m\/?s|range.*(ball|stone).*thrown|thrown.*range/i,
    `Good question. Sharma Sir's trick first: write T, H and R in the margin.\n\nRange **R = u² sin 2θ / g**. Here u = 20 m/s and θ = 30°, so what is 2θ, and what is sin of that?\n\nPut the numbers in and tell me what R you get.\n${S}\nWrite the range formula first. Two theta is sixty degrees. Put the numbers in and tell me what you get.`,
    `Here is the full working.\n\n1. Range: R = u² sin 2θ / g\n2. u² = 20² = 400, and sin 2θ = sin 60° = √3/2 ≈ 0.866\n3. R = 400 × 0.866 / 10 = **34.6 m**\n\nCheck with Sharma Sir's rule: 60° would land at the same spot (complementary angles), but go higher and stay longer in the air.\n\n**Final answer: R ≈ 34.6 m**\n${S}\nThe range is u squared sine two theta over g. Four hundred times point eight six six over ten, about thirty four point six metres.`,
  ],
  [
    /45|maximum range|range.*maxim/i,
    null,
    `Because the range is **R = u² sin 2θ / g**, and sin 2θ can never be more than 1.\n\nsin 2θ = 1 exactly when 2θ = 90°, so **θ = 45°**. Then R max = u² / g.\n\nAs Sharma Sir says in class: complementary angles (30° and 60°) give the same range, and 45° sits right in the middle.\n${S}\nRange is u squared sine two theta over g. Sine two theta is largest when two theta is ninety degrees, so theta is forty five degrees.`,
  ],
  [
    /dropped|same time|thrown horizontally/i,
    null,
    `They land **at the same time**.\n\nBoth start with zero vertical velocity and fall under the same g, so t = √(2h/g) for both. The horizontal speed only decides *how far* the thrown one lands, not *when*.\n\nSharma Sir's line: "girne ka time sirf height pe depend karta hai."\n${S}\nThey land together. The time to fall depends only on the height, not on the horizontal speed.`,
  ],
  [
    /river|boat/i,
    `Start with the case Sharma Sir always asks first: do you want the **shortest time** or the **shortest path**?\n\nFor the shortest time, which way should the boat point? Tell me, and then the time is width divided by which speed?\n${S}\nFirst decide: shortest time or shortest path? For shortest time, which way does the boat point?`,
    `**Shortest time:** point the boat straight across. t = d / v, and it drifts u·d / v downstream.\n\n**Shortest path:** point upstream at angle θ with sin θ = u / v. Then t = d / √(v² − u²). This works only if v > u.\n\n**Final answer: shortest time t = d / v; shortest path needs sin θ = u / v**\n${S}\nFor shortest time point straight across, time is width over boat speed. For shortest path point upstream with sine theta equal to u over v.`,
  ],
  [
    /atwood|pulley/i,
    `Draw two free body diagrams, one for each mass, with only the forces acting on that mass.\n\nFor the heavier mass m1 going down: m1 g − T = m1 a. Write the same for m2 going up, then add the two equations. What do you get for a?\n${S}\nDraw a free body diagram for each mass. Write the equation for each, then add them.`,
    `Adding m1 g − T = m1 a and T − m2 g = m2 a:\n\n**a = (m1 − m2) g / (m1 + m2)**\n\nPut a back in either equation: **T = 2 m1 m2 g / (m1 + m2)**.\n\n**Final answer: a = (m1 − m2) g / (m1 + m2), T = 2 m1 m2 g / (m1 + m2)**\n${S}\nAcceleration is m one minus m two, times g, over m one plus m two.`,
  ],
  [
    /ऊँचाई|ऊंचाई|अधिकतम|प्रक्षेप्य/,
    null,
    `अधिकतम ऊँचाई **H = u² sin² θ / 2g** होती है।\n\nसबसे ऊँचे बिंदु पर ऊर्ध्वाधर वेग शून्य होता है, पर कुल वेग शून्य नहीं: वह u cos θ है, क्षैतिज दिशा में। शर्मा सर कहते हैं, यह JEE Main का सबसे आम जाल है।\n${S}\nअधिकतम ऊँचाई u स्क्वेयर साइन स्क्वेयर थीटा बटा दो g होती है।`,
  ],
  [
    /test|exam on|friday|syllabus for/i,
    null,
    `I am not sure what Sharma Sir has planned for the test, so I have asked him. Until then, revise projectile motion and relative motion: those are in his notes this week.\n${S}\nI am not sure what is in the test, so I have asked Sharma Sir.`,
  ],
  [
    /entropy|thermo|carnot|heat engine/i,
    null,
    `A Carnot engine's efficiency is **η = 1 − T_cold / T_hot**, with both temperatures in kelvin. It is the most efficient engine possible between those two temperatures.\n\nThis is not in Sharma Sir's notes yet, so he will check this answer.\n${S}\nEfficiency is one minus T cold over T hot, in kelvin.`,
  ],
];

const GENERIC = `Let me think this through with you. Tell me which chapter this is from and what you have tried so far, and I will take it one step at a time.\n${S}\nWhich chapter is this from, and what have you tried so far?`;

function reply(j) {
  const msgs = Array.isArray(j.messages) ? j.messages : [];
  const sys = msgs.filter((m) => m.role === "system").map((m) => String(m.content)).join("\n");
  const text = (m) => (typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((p) => p.text ?? "").join(" ") : "");
  const users = msgs.filter((m) => m.role === "user").map(text);
  const last = users.at(-1) ?? "";
  // Background jobs (card checks, note extraction) ask for JSON: give them an empty, valid answer.
  if (/\bJSON\b/.test(sys) && !/HINT FIRST|tutor/i.test(sys.slice(0, 200))) return "[]";
  const wantsFull = /full solution now|full answer/i.test(last);
  // A request for the full answer is about the question before it.
  const about = wantsFull ? users.slice(0, -1).reverse().find((u) => ANSWERS.some(([re]) => re.test(u))) ?? last : last;
  const hit = ANSWERS.find(([re]) => re.test(about));
  if (!hit) return GENERIC;
  const [, hint, full] = hit;
  return hint && /HINT FIRST/.test(sys) && !wantsFull ? hint : full;
}

http
  .createServer((req, res) => {
    if (req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ data: [{ id: "demo-model" }] }));
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      let j = {};
      try {
        j = JSON.parse(body || "{}");
      } catch {}
      const out = reply(j);
      if (!j.stream) {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: out } }], usage: { prompt_tokens: 1200, completion_tokens: 150 } }));
      }
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      // Stream in small pieces at a believable speed, so the demo looks like a real answer arriving.
      const parts = out.match(/[\s\S]{1,6}/g) ?? [];
      let i = 0;
      const tick = () => {
        if (i < parts.length) {
          res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: parts[i++] } }] })}\n\n`);
          setTimeout(tick, 12);
        } else {
          res.write("data: [DONE]\n\n");
          res.end();
        }
      };
      setTimeout(tick, 350);
    });
  })
  .listen(port, "127.0.0.1", () => console.log(`demo model on http://127.0.0.1:${port}/v1`));
