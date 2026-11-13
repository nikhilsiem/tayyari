// Life for the canvas avatar, as a small state machine with no rendering in it: blinks, gaze, brows and
// head movement. Avatar.tsx reads the public pose fields each frame. No allocation in update(); the
// random source is injectable so tests (and the Playwright stats) are repeatable.
//
// Design notes (what "natural" means here):
//  - Blinks: gap 2-6 s, 12 % doubles, plus a blink at the start of most sentences and at big gaze shifts
//    (people blink when they look away). A blink closes quickly and opens more slowly (CLOSE_S < OPEN_S, as
//    real eyelids do: ~80 ms down, ~160 ms up).
//  - Gaze: fast saccades (exponential, ~40 ms) between fixation points, a very slow drift on top.
//    Speaking/listening: back to the camera with tiny micro-saccades and a rare short glance away.
//    Thinking: wanders up and sideways, dwelling 0.7-2 s. All amplitudes are fractions of the eye box.
//  - Head: nods are a damped spring kicked by loudness peaks (stressed syllables) while Vigya speaks, and
//    by small "uh-huh" impulses while the student speaks. Idle sway is two slow sines. Breathing is separate.
//  - Brows: raised by emphasis (the same peaks), by question sentences (caption ends with "?"), and a
//    little while listening/thinking.
export type MotionState = "idle" | "listening" | "thinking" | "speaking";

export const BLINK = { CLOSE_S: 0.085, HOLD_S: 0.03, OPEN_S: 0.16, DOUBLE_GAP_S: 0.3, MIN_GAP_S: 2, MAX_GAP_S: 6, DOUBLE_P: 0.12 } as const;
/** Blink at the start of a sentence with this probability; at a gaze shift larger than GAZE_BLINK_MIN. */
export const SENTENCE_BLINK_P = 0.6;
export const GAZE_BLINK_P = 0.5;
export const GAZE_BLINK_MIN = 0.45;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const approach = (cur: number, target: number, dt: number, tau: number) => cur + (target - cur) * (1 - Math.exp(-dt / tau));

export interface MotionInput {
  state: MotionState;
  /** Smoothed Vigya mouth level 0..1. */
  level: number;
  /** Student mic level 0..1. */
  userLevel: number;
  /** Respect prefers-reduced-motion: blinks only. */
  reduce: boolean;
}

/** mulberry32: small seeded PRNG. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class AvatarMotion {
  /** 0 open .. 1 closed. */
  blink = 0;
  /** Gaze, -1..1 in each axis (x right, y down), fixation + drift. */
  gazeX = 0;
  gazeY = 0;
  /** Brow raise 0..1. */
  brow = 0;
  /** Head nod, roughly -1..1 (positive = chin down). */
  nod = 0;
  /** Idle sway: x as a fraction of canvas width, rotation in radians. */
  swayX = 0;
  swayRot = 0;
  /** Resting head tilt in radians (thinking / listening). */
  tilt = 0;
  /** Blink start times (s), most recent last; capped, for stats. */
  blinkLog: number[] = [];
  gazeShifts = 0;

  private blinkStart = -1;
  private blinkDouble = false;
  private lastBlinkStart = -10;
  private nextBlink: number;
  private pendingBlinkAt = -1;
  private gTx = 0;
  private gTy = 0;
  private nextSaccade = 0;
  private glanceReturn = -1;
  private nodVel = 0;
  private lastNodAt = -10;
  private lSlow = 0;
  private lPrev = 0;
  private userSince = 0;
  private nextUserNod = 0;
  private userWas = false;
  private lastUserVoice = -10;
  private browEmph = 0;
  private qStart = -1;
  private qEnd = -1;
  private prevState: MotionState = "idle";

  constructor(private rand: () => number = Math.random) {
    this.nextBlink = 1.2 + this.rand() * 2;
  }

  /** Anchor the schedule to the clock's current time (call once before the first update). */
  start(t: number): void {
    this.nextBlink = t + 1.2 + this.rand() * 2;
    this.nextSaccade = t + 0.8;
    this.blinkStart = -1;
    this.pendingBlinkAt = -1;
  }

  /** Blink right now (avatar lab button). */
  blinkNow(t: number): void {
    if (this.blinkStart < 0) this.pendingBlinkAt = t;
  }

  private gap() {
    return BLINK.MIN_GAP_S + this.rand() * (BLINK.MAX_GAP_S - BLINK.MIN_GAP_S);
  }

  /** Ask for a blink after `delay` seconds (ignored if one just happened or one is about to). */
  requestBlink(t: number, delay: number): void {
    if (this.blinkStart >= 0 || this.pendingBlinkAt >= 0) return;
    if (t - this.lastBlinkStart < 1.0) return;
    if (this.nextBlink - t < 0.6 + delay) return; // the scheduled one is almost due
    this.pendingBlinkAt = t + delay;
  }

  /** A new sentence of Vigya's reply starts. Question sentences raise the brows. */
  sentence(text: string, t: number): void {
    if (this.rand() < SENTENCE_BLINK_P) this.requestBlink(t, 0.04 + this.rand() * 0.12);
    if (/\?\s*["')\]]*\s*$/.test(text)) {
      this.qStart = t;
      this.qEnd = t + 0.6 + text.length / 15; // about 15 characters per second of speech
    } else {
      this.qStart = this.qEnd = -1;
    }
  }

  /** Kick the nod spring so the nod peaks at about `peak` (the spring's impulse response peaks at 0.067 x velocity). */
  private kickNod(peak: number) {
    this.nodVel += peak * 15;
  }

  private saccade(t: number, state: MotionState, userSpeaking: boolean) {
    const r = this.rand;
    const px = this.gTx;
    const py = this.gTy;
    if (state === "thinking") {
      // Wander: mostly up and to a side.
      const side = r() < 0.5 ? -1 : 1;
      this.gTx = side * (0.45 + r() * 0.55);
      this.gTy = -0.75 + r() * 0.85;
      this.nextSaccade = t + 0.7 + r() * 1.3;
    } else if (state === "speaking") {
      if (this.glanceReturn < 0 && r() < 0.07) {
        // A short glance away, then straight back to the camera.
        this.gTx = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.2);
        this.gTy = -0.1 - r() * 0.25;
        this.glanceReturn = t + 0.6 + r() * 0.5;
        this.nextSaccade = this.glanceReturn;
      } else {
        this.glanceReturn = -1;
        this.gTx = (r() - 0.5) * 0.3;
        this.gTy = (r() - 0.5) * 0.25;
        this.nextSaccade = t + 0.5 + r() * 1.3;
      }
    } else if (state === "listening") {
      this.glanceReturn = -1;
      this.gTx = (r() - 0.5) * (userSpeaking ? 0.2 : 0.3);
      this.gTy = (r() - 0.5) * 0.2;
      this.nextSaccade = t + 0.6 + r() * 1.6;
    } else {
      this.glanceReturn = -1;
      this.gTx = (r() - 0.5) * 0.7;
      this.gTy = (r() - 0.5) * 0.4;
      this.nextSaccade = t + 1.2 + r() * 1.8;
    }
    this.gazeShifts++;
    if (Math.hypot(this.gTx - px, this.gTy - py) > GAZE_BLINK_MIN && r() < GAZE_BLINK_P) this.requestBlink(t, 0.03);
  }

  update(t: number, dt: number, inp: MotionInput): void {
    const r = this.rand;
    const { state, level, userLevel, reduce } = inp;
    const speaking = state === "speaking" || level > 0.04;
    // The student counts as speaking through short pauses between words (0.6 s hangover).
    if (userLevel > 0.1) this.lastUserVoice = t;
    const userSpeaking = t - this.lastUserVoice < 0.6;

    /* ---- blinks (always on, even with reduced motion: they are small and make her look alive) ---- */
    if (this.blinkStart < 0) {
      if ((this.pendingBlinkAt >= 0 && t >= this.pendingBlinkAt) || t >= this.nextBlink) {
        this.blinkStart = t;
        this.lastBlinkStart = t;
        this.pendingBlinkAt = -1;
        this.blinkDouble = r() < BLINK.DOUBLE_P;
        this.nextBlink = t + this.gap() + (this.blinkDouble ? BLINK.DOUBLE_GAP_S : 0);
        if (this.blinkLog.length > 400) this.blinkLog.shift();
        this.blinkLog.push(t);
      }
    }
    if (this.blinkStart >= 0) {
      const e = t - this.blinkStart;
      let a = blinkCurve(e);
      if (this.blinkDouble) a = Math.max(a, blinkCurve(e - BLINK.DOUBLE_GAP_S));
      this.blink = a;
      if (e > (this.blinkDouble ? BLINK.DOUBLE_GAP_S : 0) + BLINK.CLOSE_S + BLINK.HOLD_S + BLINK.OPEN_S) {
        this.blinkStart = -1;
        this.blink = 0;
      }
    }

    if (reduce) {
      this.gazeX = this.gazeY = this.brow = this.nod = this.swayX = this.swayRot = this.tilt = 0;
      this.prevState = state;
      return;
    }

    /* ---- gaze ---- */
    if (state !== this.prevState) {
      // Thinking starts with a look away; speaking/listening bring the eyes back to the camera now.
      this.glanceReturn = -1;
      this.nextSaccade = t + (state === "thinking" ? 0.25 : 0.05);
      this.prevState = state;
    }
    if (t >= this.nextSaccade) this.saccade(t, state, userSpeaking);
    this.gazeX = approach(this.gazeX, this.gTx, dt, 0.04);
    this.gazeY = approach(this.gazeY, this.gTy, dt, 0.04);

    /* ---- nods ---- */
    // Stress: loudness rising well above its slow average.
    this.lSlow = approach(this.lSlow, level, dt, 0.4);
    const rising = level > this.lPrev;
    if (speaking && rising && level > this.lSlow * 1.35 + 0.08 && t - this.lastNodAt > 0.8) {
      const amp = clamp((level - this.lSlow) * 2.4, 0.3, 1);
      this.kickNod(0.5 + 0.5 * amp);
      this.browEmph = Math.max(this.browEmph, amp * 0.7);
      this.lastNodAt = t;
    }
    this.lPrev = level;
    // Attentive micro-nods while the student speaks, and one at the end of a phrase.
    if (userSpeaking) {
      if (!this.userWas) {
        this.userSince = t;
        this.nextUserNod = t + 1.2 + r() * 1.5;
      }
      if (t >= this.nextUserNod && state !== "speaking") {
        this.kickNod(0.25 + r() * 0.15);
        this.nextUserNod = t + 1.8 + r() * 1.8;
      }
    } else if (this.userWas && t - this.userSince > 1.5 && r() < 0.5 && state !== "speaking") {
      this.kickNod(0.5);
    }
    this.userWas = userSpeaking;
    // Damped spring (omega ~ 7.5 rad/s, zeta ~ 0.6): a nod is down and back up in about 0.8 s.
    const k = 56;
    const c = 9;
    this.nodVel += (-k * this.nod - c * this.nodVel) * dt;
    this.nod = clamp(this.nod + this.nodVel * dt, -1.4, 1.4);

    /* ---- brows ---- */
    this.browEmph = approach(this.browEmph, 0, dt, 0.35);
    let q = 0;
    if (this.qEnd > t) q = 0.4 + 0.5 * smooth((t - this.qStart) / Math.max(0.1, this.qEnd - this.qStart));
    const attentive = state === "thinking" ? 0.22 : state === "listening" && userSpeaking ? 0.18 : 0;
    const target = clamp(Math.max(q, this.browEmph, attentive));
    this.brow = approach(this.brow, target, dt, target > this.brow ? 0.12 : 0.28);

    /* ---- head: idle sway and resting tilt ---- */
    this.swayX = 0.0016 * Math.sin((t * 2 * Math.PI) / 9.1) + 0.0007 * Math.sin((t * 2 * Math.PI) / 5.3 + 1.1);
    this.swayRot = 0.0045 * Math.sin((t * 2 * Math.PI) / 13.3 + 0.6) + 0.002 * Math.sin((t * 2 * Math.PI) / 7.7);
    const tiltTarget = state === "thinking" ? -0.022 : state === "listening" ? 0.01 : 0;
    this.tilt = approach(this.tilt, tiltTarget, dt, 0.35);

    // Slow gaze drift rides on top of the fixation (added in Avatar via driftX/driftY).
    this.driftX = 0.05 * Math.sin(t * 0.9 + 1.3) + 0.03 * Math.sin(t * 1.7 + 0.2);
    this.driftY = 0.035 * Math.sin(t * 0.7 + 2.1) + 0.02 * Math.sin(t * 1.3);

  }

  driftX = 0;
  driftY = 0;
}

/** One blink's eyelid closure at `e` seconds after it started: eased close, short hold, slower eased open. */
export function blinkCurve(e: number): number {
  if (e <= 0) return 0;
  const { CLOSE_S, HOLD_S, OPEN_S } = BLINK;
  if (e < CLOSE_S) return smooth(e / CLOSE_S);
  if (e < CLOSE_S + HOLD_S) return 1;
  if (e < CLOSE_S + HOLD_S + OPEN_S) return 1 - smooth((e - CLOSE_S - HOLD_S) / OPEN_S);
  return 0;
}
