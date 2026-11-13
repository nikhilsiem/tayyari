import { describe, expect, it } from "vitest";
import { AvatarMotion, BLINK, blinkCurve, seededRandom, type MotionInput } from "./avatar-motion";
import { shapeFromTilt, spectralTilt, tiltFromRatio, WIDTH_MAX, WIDTH_MIN, type MouthShape } from "./avatar-voice";

const DT = 1 / 60;
function run(m: AvatarMotion, seconds: number, inp: Partial<MotionInput> | ((t: number) => Partial<MotionInput>), t0 = 0, each?: (t: number) => void) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * DT;
    const extra = typeof inp === "function" ? inp(t) : inp;
    m.update(t, DT, { state: "idle", level: 0, userLevel: 0, reduce: false, ...extra });
    each?.(t);
  }
  return t0 + seconds;
}
const fresh = (seed = 7) => {
  const m = new AvatarMotion(seededRandom(seed));
  m.start(0);
  return m;
};

describe("blink model", () => {
  it("closes faster than it opens, and is fully closed in between", () => {
    const tClose = [0.01, 0.02, 0.04, 0.06, 0.085].find((e) => blinkCurve(e) >= 0.99)!;
    expect(tClose).toBeLessThanOrEqual(0.0851);
    let tOpen = 0;
    for (let e = BLINK.CLOSE_S + BLINK.HOLD_S; e < 0.5; e += 0.001) if (blinkCurve(e) <= 0.01) (tOpen = e - BLINK.CLOSE_S - BLINK.HOLD_S), (e = 1);
    expect(tOpen).toBeGreaterThan(BLINK.CLOSE_S * 1.5);
    expect(blinkCurve(BLINK.CLOSE_S + BLINK.HOLD_S / 2)).toBe(1);
    expect(blinkCurve(-1)).toBe(0);
    expect(blinkCurve(1)).toBe(0);
  });

  it("idles with a 2-6 s rhythm (gaze shifts may add earlier blinks, never inside a second) and about one in eight a double", () => {
    const m = fresh();
    const series: number[] = [];
    run(m, 900, { state: "idle" }, 0, () => series.push(m.blink));
    const starts: number[] = [];
    let prevB = 0;
    series.forEach((b, i) => {
      if (b > 0.01 && prevB <= 0.01) starts.push(i * DT);
      prevB = b;
    });
    expect(starts.length).toBeGreaterThan(150);
    let doubles = 0;
    const singles: number[] = [];
    for (let i = 1; i < starts.length; i++) {
      const gap = starts[i]! - starts[i - 1]!;
      if (gap < 0.45) doubles++;
      else singles.push(gap);
    }
    const mean = singles.reduce((a, b) => a + b, 0) / singles.length;
    expect(Math.min(...singles)).toBeGreaterThanOrEqual(1.0);
    expect(singles.filter((g) => g >= 2).length / singles.length).toBeGreaterThan(0.6);
    expect(Math.max(...singles)).toBeLessThanOrEqual(6.9); // 6 s + a double's 0.3 s + one frame
    expect(mean).toBeGreaterThan(2.8);
    expect(mean).toBeLessThan(5.2);
    const frac = doubles / starts.length;
    expect(frac).toBeGreaterThan(0.05);
    expect(frac).toBeLessThan(0.2);
  });

  it("blinks at the start of most sentences, never twice in a second", () => {
    let hit = 0;
    const trials = 300;
    for (let k = 0; k < trials; k++) {
      const m = fresh(100 + k);
      let t = run(m, 3 + (k % 7) * 0.37, { state: "speaking", level: 0.3 });
      const before = m.blinkLog.length;
      m.sentence("A statement.", t);
      t = run(m, 0.3, { state: "speaking", level: 0.3 }, t);
      if (m.blinkLog.length > before) hit++;
    }
    expect(hit / trials).toBeGreaterThan(0.35);
    expect(hit / trials).toBeLessThan(0.75);
    const m = fresh(5);
    const t = run(m, 4, {});
    m.sentence("x.", t);
    run(m, 5, {}, t);
    const l = m.blinkLog;
    for (let i = 1; i < l.length; i++) expect(l[i]! - l[i - 1]!).toBeGreaterThan(1.0);
  });
});

describe("gaze", () => {
  it("wanders when thinking and stays near the camera when speaking or listening", () => {
    const m = fresh();
    let t = run(m, 5, { state: "speaking", level: 0.3 });
    let maxS = 0;
    let sumS = 0;
    let n = 0;
    t = run(m, 60, { state: "speaking", level: 0.3 }, t, () => {
      const g = Math.hypot(m.gazeX, m.gazeY);
      maxS = Math.max(maxS, g);
      sumS += g;
      n++;
    });
    expect(sumS / n).toBeLessThan(0.3);
    expect(maxS).toBeLessThan(0.85);
    let maxT = 0;
    t = run(m, 30, { state: "thinking" }, t, () => (maxT = Math.max(maxT, Math.abs(m.gazeX))));
    expect(maxT).toBeGreaterThan(0.45);
    // back to the camera quickly when she starts listening
    t = run(m, 0.8, { state: "listening" }, t);
    expect(Math.hypot(m.gazeX, m.gazeY)).toBeLessThan(0.3);
  });

  it("blinks along with large gaze shifts", () => {
    let withBlink = 0;
    let shifts = 0;
    for (let k = 0; k < 60; k++) {
      const m = fresh(300 + k);
      const t = run(m, 6, { state: "listening" });
      const b0 = m.blinkLog.length;
      const s0 = m.gazeShifts;
      run(m, 12, { state: "thinking" }, t);
      shifts += m.gazeShifts - s0;
      withBlink += m.blinkLog.length - b0;
    }
    expect(shifts).toBeGreaterThan(60 * 5);
    expect(withBlink / 60).toBeGreaterThan(2); // 12 s of thinking: gaze-linked blinks on top of the 2-6 s rhythm
  });

  it("holds gaze, brows, nods and sway still with reduced motion, but still blinks", () => {
    const m = fresh();
    let maxOther = 0;
    run(m, 60, { state: "thinking", level: 0.5, userLevel: 0.5, reduce: true }, 0, () => {
      maxOther = Math.max(maxOther, Math.abs(m.gazeX), Math.abs(m.gazeY), m.brow, Math.abs(m.nod), Math.abs(m.swayX), Math.abs(m.swayRot));
    });
    expect(maxOther).toBe(0);
    expect(m.blinkLog.length).toBeGreaterThan(8);
  });
});

describe("head and brows", () => {
  it("nods on loudness peaks while speaking, and not in silence", () => {
    const m = fresh(11);
    let maxSil = 0;
    run(m, 10, { state: "idle" }, 0, () => (maxSil = Math.max(maxSil, Math.abs(m.nod)))); // idle
    expect(maxSil).toBe(0);
    let maxNod = 0;
    let nods = 0;
    let prev = 0;
    run(
      m,
      20,
      (t) => ({ state: "speaking", level: Math.max(0, Math.sin(t * 7)) * (0.35 + 0.35 * Math.abs(Math.sin(t * 1.3))) }),
      10,
      () => {
        maxNod = Math.max(maxNod, Math.abs(m.nod));
        if (m.nod > 0.15 && prev <= 0.15) nods++;
        prev = m.nod;
      },
    );
    expect(maxNod).toBeGreaterThan(0.5);
    expect(maxNod).toBeLessThan(1.4);
    expect(nods).toBeGreaterThan(5);
    expect(nods).toBeLessThan(26); // not a bobblehead: at most one nod per 0.8 s
  });

  it("gives small attentive nods while the student speaks", () => {
    const m = fresh(12);
    let nods = 0;
    let prev = 0;
    run(m, 20, { state: "listening", userLevel: 0.4 }, 0, () => {
      if (m.nod > 0.12 && prev <= 0.12) nods++;
      prev = m.nod;
    });
    expect(nods).toBeGreaterThanOrEqual(3);
    expect(nods).toBeLessThan(15);
  });

  it("raises the brows for a question and not for a statement", () => {
    const m = fresh(13);
    let t = run(m, 2, { state: "speaking", level: 0.05 });
    m.sentence("Is that clear to you now?", t);
    let maxQ = 0;
    t = run(m, 3, { state: "speaking", level: 0.05 }, t, () => (maxQ = Math.max(maxQ, m.brow)));
    expect(maxQ).toBeGreaterThan(0.4);
    t = run(m, 3, { state: "speaking", level: 0.05 }, t);
    expect(m.brow).toBeLessThan(0.05);
    m.sentence("Force equals mass times acceleration.", t);
    let maxS = 0;
    run(m, 3, { state: "speaking", level: 0.05 }, t, () => (maxS = Math.max(maxS, m.brow)));
    expect(maxS).toBeLessThan(0.1);
  });
});

describe("mouth shape from spectrum", () => {
  const db = (low: number, high: number, sr = 48000, bins = 512) => {
    const a = new Float32Array(bins);
    const hz = sr / 2 / bins;
    for (let i = 0; i < bins; i++) a[i] = i * hz < 1200 ? low : i * hz < 5000 ? high : -120;
    return a;
  };
  it("low-heavy is round/narrow, high-heavy is wide", () => {
    const oo = spectralTilt(db(-30, -60), 48000);
    const aa = spectralTilt(db(-30, -48), 48000);
    const ee = spectralTilt(db(-45, -38), 48000);
    expect(oo).toBeLessThan(0.15);
    expect(ee).toBeGreaterThan(0.7);
    expect(oo).toBeLessThan(aa);
    expect(aa).toBeLessThan(ee);
    expect(spectralTilt(new Float32Array(512).fill(-200), 48000)).toBe(-1);
    expect(tiltFromRatio(-5)).toBe(0);
    expect(tiltFromRatio(5)).toBe(1);
  });
  it("width stays within +-12 %, roundness and jaw follow tilt, and nothing moves when silent", () => {
    const s: MouthShape = { width: 1, roundness: 0, jaw: 0 };
    expect(shapeFromTilt(0, 1, s).width).toBeCloseTo(WIDTH_MIN, 5);
    expect(shapeFromTilt(1, 1, s).width).toBeCloseTo(WIDTH_MAX, 5);
    expect(shapeFromTilt(1, 1, s).roundness).toBeGreaterThan(shapeFromTilt(0, 1, s).roundness);
    expect(shapeFromTilt(1, 1, s).jaw).toBeLessThan(shapeFromTilt(0, 1, s).jaw);
    expect(shapeFromTilt(0, 0, s).width).toBe(1);
    expect(shapeFromTilt(0.45, 1, s).width).toBeCloseTo(1, 1);
  });
});
