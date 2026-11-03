"use client";
// ?demo=1 only: a canned, streamed answer so Text mode can be shown without API keys.
import type { VigyaAnswer } from "@/lib/client/ai";

const ANSWER = `Great question! Let's use **integration by parts**:

$$\\int u\\,dv = uv - \\int v\\,du$$

1. Take $u = x$ and $dv = e^x\\,dx$, so $du = dx$ and $v = e^x$.
2. Substitute: $\\int x e^x\\,dx = x e^x - \\int e^x\\,dx$.
3. Simplify:

$$\\int x e^x\\,dx = e^x(x - 1) + C$$

**Check:** differentiate $e^x(x-1)$ and you get back $x e^x$. ✅`;
const SPEAK = "Use integration by parts with u equals x. The answer is e to the x, times x minus one, plus C.";

export async function demoAsk(onToken: (display: string) => void, signal?: AbortSignal): Promise<VigyaAnswer> {
  await new Promise((r) => setTimeout(r, 900));
  const words = ANSWER.split(/(?<=\s)/);
  let out = "";
  for (const w of words) {
    if (signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
    out += w;
    onToken(out);
    await new Promise((r) => setTimeout(r, 28));
  }
  return { display: ANSWER, speak: SPEAK, source: "server" };
}
