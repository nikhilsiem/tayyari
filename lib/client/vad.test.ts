import { describe, expect, it } from "vitest";
import { FeatureExtractor, Vad } from "./vad";

const F = 20; // ms per frame
const quiet = { energy: 0.002, bandRatio: 0.5 };
const voice = { energy: 0.06, bandRatio: 0.8 };

/** Feed `ms` of identical frames; return [frameIndex, event] pairs. */
function run(vad: Vad, frame: { energy: number; bandRatio: number }, ms: number, bargeIn = false, offset = 0) {
  const events: [number, string][] = [];
  for (let i = 0; i < ms / F; i++) {
    const e = vad.process(frame, bargeIn);
    if (e) events.push([offset + i, e]);
  }
  return events;
}

describe("energy VAD state machine", () => {
  it("stays silent on background noise", () => {
    const v = new Vad({ frameMs: F });
    expect(run(v, quiet, 3000)).toEqual([]);
    expect(v.state).toBe("silence");
  });
  it("confirms speech after ~200 ms and ends after ~650 ms of silence", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    const start = run(v, voice, 800);
    expect(start).toEqual([[9, "start"]]); // 10th voiced frame = 200 ms
    expect(v.voicedMs).toBe(800);
    const end = run(v, quiet, 1000);
    expect(end).toEqual([[32, "end"]]); // 33 frames = 660 ms >= 650
    expect(v.state).toBe("silence");
  });
  it("ignores short clicks and bursts under the minimum duration", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    for (let k = 0; k < 10; k++) {
      expect(run(v, voice, 120)).toEqual([]);
      expect(run(v, quiet, 300)).toEqual([]);
    }
  });
  it("hysteresis: a quieter tail keeps the utterance alive", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    run(v, voice, 400);
    expect(run(v, { energy: 0.008, bandRatio: 0.8 }, 600)).toEqual([]); // below start, above end threshold
    expect(v.state).toBe("speech");
  });
  it("rejects out-of-band energy (fan hum, hiss)", () => {
    const v = new Vad({ frameMs: F });
    expect(run(v, { energy: 0.08, bandRatio: 0.1 }, 2000)).toEqual([]);
  });
  it("adapts to a sudden steady noise (fan switched on) within a couple of seconds", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    const fan = { energy: 0.02, bandRatio: 0.5 };
    const first = run(v, fan, 5000);
    expect(first.filter(([, e]) => e === "start").length).toBeLessThanOrEqual(1);
    expect(v.state).toBe("silence");
    expect(run(v, fan, 5000)).toEqual([]);
    // Real speech over the fan still triggers.
    expect(run(v, { energy: 0.12, bandRatio: 0.8 }, 400).map(([, e]) => e)).toEqual(["start"]);
  });
  it("barge-in needs louder and longer speech (echo resistance)", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    // Echo-level residual during playback: would start a normal turn, not a barge-in.
    expect(run(v, { energy: 0.015, bandRatio: 0.8 }, 1000, true)).toEqual([]);
    v.reset();
    run(v, quiet, 1000);
    const ev = run(v, voice, 600, true);
    expect(ev).toEqual([[22, "start"]]); // 23 frames = 460 ms (bargeInMinSpeechMs 450)
    const n = new Vad({ frameMs: F });
    run(n, quiet, 1000);
    expect(run(n, { energy: 0.015, bandRatio: 0.8 }, 400)).toEqual([[9, "start"]]);
  });
  it("does not cut off continuous speech with short dips", () => {
    const v = new Vad({ frameMs: F });
    run(v, quiet, 1000);
    const ev: string[] = [];
    for (let k = 0; k < 40; k++) {
      ev.push(...run(v, voice, 200).map(([, e]) => e));
      ev.push(...run(v, { energy: 0.02, bandRatio: 0.7 }, 60).map(([, e]) => e));
    }
    expect(ev).toEqual(["start"]);
  });
  it("forces an end at the maximum utterance length", () => {
    const v = new Vad({ frameMs: F, maxUtteranceMs: 2000 });
    run(v, quiet, 500);
    const ev = run(v, voice, 3000);
    expect(ev.slice(0, 2)).toEqual([[9, "start"], [99, "end"]]); // 100 frames = 2000 ms
  });
});

describe("FeatureExtractor", () => {
  const sr = 16000;
  const tone = (hz: number, amp = 0.3, n = 320 * 20) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / sr));
  const last = (hz: number) => {
    const fx = new FeatureExtractor(sr);
    const s = tone(hz);
    let f = fx.process(s.subarray(0, 320));
    for (let i = 320; i < s.length; i += 320) f = fx.process(s.subarray(i, i + 320));
    return f;
  };
  it("keeps speech-band energy and suppresses hum", () => {
    const speech = last(1000);
    const hum = last(50);
    expect(speech.bandRatio).toBeGreaterThan(0.5);
    expect(hum.bandRatio).toBeLessThan(0.1);
    expect(speech.rms).toBeCloseTo(0.3 / Math.SQRT2, 2);
  });
});
