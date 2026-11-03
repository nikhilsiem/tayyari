"use client";
// ?demo=1: realistic sample data so the app looks like real use (screenshots, design reviews).
// Seeds only when there are no conversations yet; add &seed=0 to keep things empty.
import type { HistoryItem } from "@/lib/types";
import { conversations, type Conversation } from "./history";
import { dayKey, seedProgress } from "./progress";

const H = 3600e3;
const D = 24 * H;

function convo(id: string, at: number, turns: [("user" | "assistant"), ("text" | "voice"), string, string?][]): Conversation {
  const items: HistoryItem[] = turns.map(([role, via, content, speak], i) => ({ id: `${id}-${i}`, role, via, content, ...(speak ? { speak } : {}), at: at + i * 40e3 }));
  return { id, title: "", createdAt: items[0].at, updatedAt: items[items.length - 1].at, mode: items[items.length - 1].via, items };
}

export function seedDemo() {
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("seed") === "0" || conversations.all().length) return;
  } catch {
    return;
  }
  const now = Date.now();
  const list = [
    convo("demo-ke", now - 0.4 * H, [
      ["user", "voice", "What is the formula for kinetic energy?"],
      ["assistant", "voice", "Kinetic energy is half m v squared. If you double the speed, the energy becomes four times. What happens if the mass doubles?\n\n**Key formula**\n\n$$KE = \\tfrac{1}{2}mv^2$$", "Kinetic energy is half m v squared."],
      ["user", "voice", "It also doubles?"],
      ["assistant", "voice", "Exactly right! Mass appears once, so energy doubles with mass. Speed is squared, so it matters much more.\n\n$KE \\propto m$, but $KE \\propto v^2$", "Exactly right!"],
    ]),
    convo("demo-int", now - 3 * H, [
      ["user", "text", "How do I find the integral of x·eˣ?"],
      ["assistant", "text", "Use **integration by parts**:\n\n$$\\int u\\,dv = uv - \\int v\\,du$$\n\n1. Take $u = x$, $dv = e^x\\,dx$, so $du = dx$ and $v = e^x$.\n2. Substitute and simplify:\n\n$$\\int x e^x\\,dx = e^x(x - 1) + C$$\n\n**Check:** differentiate $e^x(x-1)$ and you get $x e^x$. ✅", "Use integration by parts. The answer is e to the x times x minus one, plus C."],
      ["user", "voice", "Can you give me one more like this to try?"],
      ["assistant", "voice", "Sure! Try the integral of x times sine x. Tell me what you pick as u.\n\n**Try:** $\\int x\\sin x\\,dx$", "Sure! Try x times sine x."],
    ]),
    convo("demo-sf6", now - 1 * D - 2 * H, [
      ["user", "text", "Explain hybridisation in SF₆ simply."],
      ["assistant", "text", "Sulphur uses **one 3s, three 3p and two 3d** orbitals → $sp^3d^2$ hybridisation.\n\n- 6 bond pairs, 0 lone pairs\n- Shape: **octahedral**, bond angle $90^\\circ$", "SF6 is sp3d2 hybridised and octahedral."],
    ]),
    convo("demo-sa", now - 1 * D - 6 * H, [
      ["user", "voice", "Why is the SA node called the pacemaker?"],
      ["assistant", "voice", "Because it fires on its own, about seventy times a minute, faster than any other part of the heart, so it sets the rhythm.", "Because it sets the heart's rhythm."],
    ]),
    convo("demo-lc", now - 4 * D, [
      ["user", "text", "Explain Le Chatelier's principle with an example."],
      ["assistant", "text", "If a system at equilibrium is disturbed, it shifts to **reduce the disturbance**.\n\nExample: $N_2 + 3H_2 \\rightleftharpoons 2NH_3$. Increasing pressure shifts it to the right (fewer moles of gas).", "A system at equilibrium shifts to undo a change."],
    ]),
  ];
  conversations.seed(list.map((c) => ({ ...c, title: c.items.find((h) => h.role === "user")!.content.slice(0, 48) })));
  const days: Record<string, { n: number; c: number }> = {};
  for (let i = 0; i < 5; i++) days[dayKey(new Date(now - i * D))] = { n: [6, 9, 4, 12, 5][i], c: [5, 7, 3, 9, 4][i] };
  seedProgress(days);
}
