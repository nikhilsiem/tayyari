"use client";
// A fake voice engine with the same contract as lib/client/voice-session.ts. Used only with the
// ?demo=1 flag (design reviews, screenshots, demos without API keys). Cycles through the states
// with synthetic mic and mouth levels. `?vstate=<VoiceState>` pins one state for screenshots.
import type { HistoryItem, VoiceSession, VoiceSessionOptions, VoiceState } from "@/lib/types";

const SCRIPT: { q: string; a: string; notes: string }[] = [
  {
    q: "What is the formula for kinetic energy?",
    a: "Kinetic energy is half m v squared. So if you double the speed, the energy becomes four times. Can you tell me what happens if the mass doubles?",
    notes: "**Key formula**\n\n$$KE = \\tfrac{1}{2}mv^2$$",
  },
  {
    q: "It also doubles?",
    a: "Exactly right! Mass appears just once, so energy doubles with mass. Speed is squared, so it matters much more.",
    notes: "$KE \\propto m$, but $KE \\propto v^2$",
  },
];

const uid = () => Math.random().toString(36).slice(2, 10);

export async function startVoiceSession(opts: VoiceSessionOptions): Promise<VoiceSession> {
  const pinned = new URLSearchParams(window.location.search).get("vstate") as VoiceState | null;
  let state: VoiceState = "connecting";
  let muted = false;
  let ended = false;
  let step = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let raf = 0;
  let since = performance.now();

  const set = (s: VoiceState, detail?: string) => {
    state = s;
    since = performance.now();
    opts.onState(s, detail);
  };
  const later = (ms: number, fn: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(() => !ended && fn(), ms);
  };
  const turn = (role: "user" | "assistant", content: string, speak?: string): HistoryItem => ({
    id: uid(),
    role,
    content,
    ...(speak ? { speak } : {}),
    via: "voice",
    at: Date.now(),
  });

  const reply = () => {
    const s = SCRIPT[step % SCRIPT.length];
    set("thinking");
    later(1300, () => {
      set("speaking");
      // Sentence-by-sentence captions, as the real engine reports them.
      const sentences = s.a.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [s.a];
      sentences.forEach((x, i) => setTimeout(() => !ended && state === "speaking" && opts.onCaption?.(x), i * (5000 / sentences.length)));
      later(5200, () => {
        opts.onCaption?.("");
        opts.onTurn(turn("assistant", `${s.a}\n\n${s.notes}`, s.a));
        step++;
        listen();
      });
    });
  };
  const listen = () => {
    set(muted ? "paused" : "listening");
    if (muted) return;
    later(2600, () => {
      set("hearing");
      later(2200, () => {
        set("transcribing");
        later(600, () => {
          opts.onTurn(turn("user", SCRIPT[step % SCRIPT.length].q));
          reply();
        });
      });
    });
  };

  // Synthetic levels, one per animation frame.
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const t = (now - since) / 1000;
    const syll = Math.max(0, Math.sin(now / 95) * 0.5 + Math.sin(now / 37) * 0.3 + 0.25);
    const u = state === "hearing" ? 0.35 + 0.45 * Math.abs(Math.sin(now / 160)) * (0.6 + 0.4 * Math.sin(now / 410)) : state === "listening" ? 0.03 + 0.03 * Math.random() : 0;
    const v = state === "speaking" ? Math.min(1, syll * (0.75 + 0.25 * Math.sin(t * 1.7))) : 0;
    opts.onUserLevel?.(u);
    opts.onVigyaLevel(v);
  };
  raf = requestAnimationFrame(frame);

  set("connecting");
  if (pinned) later(400, () => set(pinned, pinned === "error" ? "mic_denied" : undefined));
  else later(900, listen);

  return {
    end() {
      ended = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      opts.onVigyaLevel(0);
      opts.onUserLevel?.(0);
    },
    interrupt() {
      if (state === "speaking" || state === "thinking") listen();
    },
    sendNow() {},
    setMuted(m: boolean) {
      muted = m;
      if (pinned) return set(m ? "paused" : pinned);
      if (m) {
        clearTimeout(timer);
        set("paused");
      } else if (state === "paused") listen();
    },
    sendText(text: string) {
      if (!text.trim()) return;
      opts.onTurn(turn("user", text.trim()));
      reply();
    },
  };
}

export function getLastLatency() {
  return null;
}
