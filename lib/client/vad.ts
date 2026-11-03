// Energy-based voice activity detection for voice mode (pure, unit-tested in vad.test.ts).
//
// Why not Silero (@ricky0123/vad-web): it needs ~2 MB of ONNX model plus ~10 MB of onnxruntime
// wasm on first use and steady CPU on low-end Android, and it fires on TV speech just like an
// energy VAD would. Instead:
//  - the browser's noiseSuppression/echoCancellation/autoGainControl clean the mic first;
//  - energy is measured only in the speech band (~200-3800 Hz, cascaded one-pole filters), so fan
//    hum and hiss barely register, and frames whose energy is mostly outside the band are ignored;
//  - the noise floor is a minimum-statistics estimate (min over the last 1.5 s; 3 s during speech),
//    so a fan or TV that starts mid-call is absorbed within a few seconds;
//  - hysteresis (start threshold > end threshold), a minimum speech duration before "start", and
//    an end-of-speech hangover; barge-in uses a higher threshold and longer minimum to resist echo;
//  - the server transcript is a second gate: empty transcripts are discarded.

export interface FrameFeatures {
  /** Full-band RMS (0..1), for level meters. */
  rms: number;
  /** RMS of the speech band; what the VAD thresholds. */
  energy: number;
  /** Share of signal energy in the speech band (0..1). */
  bandRatio: number;
}

/** Speech-band energy extractor. Keeps filter state across frames; one per stream. */
export class FeatureExtractor {
  private hpA: number;
  private lpA: number;
  private hp1 = { x: 0, y: 0 };
  private hp2 = { x: 0, y: 0 };
  private lp1 = 0;
  private lp2 = 0;

  constructor(sampleRate: number, lowHz = 200, highHz = 3800) {
    const dt = 1 / sampleRate;
    const rcHp = 1 / (2 * Math.PI * lowHz);
    const rcLp = 1 / (2 * Math.PI * highHz);
    this.hpA = rcHp / (rcHp + dt);
    this.lpA = dt / (rcLp + dt);
  }

  process(samples: Float32Array): FrameFeatures {
    let sumAll = 0;
    let sumBand = 0;
    const { hpA, lpA } = this;
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i]!;
      sumAll += x * x;
      const h1 = hpA * (this.hp1.y + x - this.hp1.x);
      this.hp1.x = x;
      this.hp1.y = h1;
      const h2 = hpA * (this.hp2.y + h1 - this.hp2.x);
      this.hp2.x = h1;
      this.hp2.y = h2;
      this.lp1 += lpA * (h2 - this.lp1);
      this.lp2 += lpA * (this.lp1 - this.lp2);
      sumBand += this.lp2 * this.lp2;
    }
    const n = Math.max(1, samples.length);
    const rms = Math.sqrt(sumAll / n);
    const energy = Math.sqrt(sumBand / n);
    return { rms, energy, bandRatio: sumAll > 1e-12 ? Math.min(1, sumBand / sumAll) : 0 };
  }
}

export interface VadConfig {
  /** Duration of one frame (ms). */
  frameMs: number;
  /** Voiced time needed before "start" (ms). */
  minSpeechMs: number;
  /** Silence that ends an utterance (ms). */
  endSilenceMs: number;
  /** Unvoiced gap tolerated while confirming a start (ms). */
  startGapMs: number;
  /** Start threshold = max(minEnergy, floor * startRatio). */
  startRatio: number;
  minEnergy: number;
  /** End (hysteresis) threshold = max(minEndEnergy, floor * endRatio). */
  endRatio: number;
  minEndEnergy: number;
  /** Barge-in (while Vigya speaks): stricter start to resist echo. */
  bargeInRatio: number;
  bargeInMinEnergy: number;
  bargeInMinSpeechMs: number;
  /** Frames with less of their energy in the speech band than this are not speech. */
  minBandRatio: number;
  /**
   * Window for the minimum-statistics noise floor (ms) and its bias factor. A longer window is
   * used during speech so a fast, continuous talker is not mistaken for steady noise.
   */
  floorWindowMs: number;
  speechFloorWindowMs: number;
  floorBias: number;
  /** Force "end" after this much speech (Sarvam REST takes < 30 s). */
  maxUtteranceMs: number;
}

export const DEFAULT_VAD: VadConfig = {
  frameMs: 20,
  minSpeechMs: 200,
  endSilenceMs: 650,
  startGapMs: 80,
  startRatio: 3,
  minEnergy: 0.006,
  endRatio: 1.8,
  minEndEnergy: 0.004,
  bargeInRatio: 7,
  bargeInMinEnergy: 0.035,
  bargeInMinSpeechMs: 450,
  minBandRatio: 0.25,
  floorWindowMs: 1500,
  speechFloorWindowMs: 3000,
  floorBias: 1.5,
  maxUtteranceMs: 15_000,
};

export type VadState = "silence" | "maybe" | "speech";
export type VadEvent = "start" | "end";

export class Vad {
  readonly cfg: VadConfig;
  state: VadState = "silence";
  noiseFloor = 0.002;
  /** Frames since the current candidate/utterance began (for pre-roll bookkeeping). */
  utteranceFrames = 0;
  /** Voiced time in the current utterance (ms). */
  voicedMs = 0;
  /** Trailing unvoiced time in the current utterance (ms). */
  silenceMs = 0;
  private gapMs = 0;
  private history: number[] = [];

  constructor(cfg: Partial<VadConfig> = {}) {
    this.cfg = { ...DEFAULT_VAD, ...cfg };
  }

  reset(): void {
    this.state = "silence";
    this.utteranceFrames = 0;
    this.voicedMs = 0;
    this.silenceMs = 0;
    this.gapMs = 0;
  }

  startThreshold(bargeIn = false): number {
    const c = this.cfg;
    return bargeIn ? Math.max(c.bargeInMinEnergy, this.noiseFloor * c.bargeInRatio) : Math.max(c.minEnergy, this.noiseFloor * c.startRatio);
  }

  endThreshold(): number {
    return Math.max(this.cfg.minEndEnergy, this.noiseFloor * this.cfg.endRatio);
  }

  private updateFloor(energy: number): void {
    const c = this.cfg;
    const maxN = Math.max(1, Math.round(Math.max(c.floorWindowMs, c.speechFloorWindowMs) / c.frameMs));
    const n = Math.max(1, Math.round((this.state === "silence" ? c.floorWindowMs : c.speechFloorWindowMs) / c.frameMs));
    this.history.push(energy);
    if (this.history.length > maxN) this.history.shift();
    let min = Infinity;
    for (let i = Math.max(0, this.history.length - n); i < this.history.length; i++) if (this.history[i]! < min) min = this.history[i]!;
    const target = Math.min(0.1, Math.max(1e-4, min * c.floorBias));
    // Fall quickly, rise slowly (time constant ~0.5 s at 20 ms frames).
    this.noiseFloor += (target - this.noiseFloor) * (target < this.noiseFloor ? 0.3 : 0.04);
  }

  /**
   * Feed one frame. `bargeIn` = Vigya is speaking, so a stricter start is used.
   * Returns "start" when speech is confirmed and "end" when it is over.
   */
  process(f: Pick<FrameFeatures, "energy" | "bandRatio">, bargeIn = false): VadEvent | null {
    const c = this.cfg;
    const inBand = f.bandRatio >= c.minBandRatio;
    this.updateFloor(f.energy);
    switch (this.state) {
      case "silence": {
        if (inBand && f.energy > this.startThreshold(bargeIn)) {
          this.state = "maybe";
          this.utteranceFrames = 1;
          this.voicedMs = c.frameMs;
          this.gapMs = 0;
          this.silenceMs = 0;
          return this.confirm(bargeIn);
        }
        return null;
      }
      case "maybe": {
        this.utteranceFrames++;
        if (inBand && f.energy > this.startThreshold(bargeIn)) {
          this.voicedMs += c.frameMs;
          this.gapMs = 0;
          return this.confirm(bargeIn);
        }
        this.gapMs += c.frameMs;
        if (this.gapMs > c.startGapMs) this.reset();
        return null;
      }
      case "speech": {
        this.utteranceFrames++;
        if (inBand && f.energy > this.endThreshold()) {
          this.voicedMs += c.frameMs;
          this.silenceMs = 0;
        } else {
          this.silenceMs += c.frameMs;
        }
        if (this.silenceMs >= c.endSilenceMs || this.utteranceFrames * c.frameMs >= c.maxUtteranceMs) {
          this.state = "silence";
          return "end";
        }
        return null;
      }
    }
  }

  private confirm(bargeIn: boolean): VadEvent | null {
    const need = bargeIn ? this.cfg.bargeInMinSpeechMs : this.cfg.minSpeechMs;
    if (this.voicedMs >= need) {
      this.state = "speech";
      this.silenceMs = 0;
      return "start";
    }
    return null;
  }
}
