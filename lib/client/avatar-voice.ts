// Mouth shape from the audio spectrum. A single spectral-tilt number says how "front" the vowel is:
//   low-frequency heavy (oo, oh, aa)  -> 0   rounded lips, narrower mouth
//   high-frequency heavy (ee, s, sh)  -> 1   spread lips, wider mouth, smaller opening
// It is the log ratio of energy in 1.5-5 kHz to 100-1000 Hz (roughly F2+ versus F1), computed from an
// AnalyserNode's dB spectrum. Pure and allocation-free: the caller owns the Float32Array.
const LOW_HZ: [number, number] = [100, 1000];
const HIGH_HZ: [number, number] = [1500, 5000];

/** Map the log10 high/low energy ratio to 0..1. Vowels sit about -1.4 (oo/aa) .. -0.2 (ee); sibilants go above 0. */
export function tiltFromRatio(log10Ratio: number): number {
  return Math.min(1, Math.max(0, (log10Ratio + 1.4) / 1.6));
}

/** `db` is AnalyserNode.getFloatFrequencyData output (dB per bin); returns tilt 0..1, or -1 when there is no signal. */
export function spectralTilt(db: Float32Array, sampleRate: number): number {
  const bins = db.length;
  const hzPerBin = sampleRate / 2 / bins;
  let low = 0;
  let high = 0;
  const lo0 = Math.max(1, Math.floor(LOW_HZ[0] / hzPerBin));
  const lo1 = Math.ceil(LOW_HZ[1] / hzPerBin);
  const hi0 = Math.floor(HIGH_HZ[0] / hzPerBin);
  const hi1 = Math.min(bins - 1, Math.ceil(HIGH_HZ[1] / hzPerBin));
  for (let i = lo0; i <= lo1 && i < bins; i++) low += Math.pow(10, db[i]! / 10);
  for (let i = hi0; i <= hi1; i++) high += Math.pow(10, db[i]! / 10);
  if (!(low > 1e-12)) return -1;
  return tiltFromRatio(Math.log10((high + 1e-12) / low));
}

export interface MouthShape {
  /** Lip-corner scale: 1 = photo width, <1 rounded/narrow, >1 spread. */
  width: number;
  /** Exponent of the opening's outline: 2 = round, 3.4 = wide and flat. */
  roundness: number;
  /** Multiplier on jaw opening. */
  jaw: number;
}

/** Tilt (0..1) and loudness (0..1) -> lip geometry. Width change fades in with loudness so closed lips stay put. */
export function shapeFromTilt(tilt: number, loudness: number, out: MouthShape): MouthShape {
  const open = Math.min(1, Math.max(0, loudness * 2.6));
  out.width = 1 + (WIDTH_MIN + (WIDTH_MAX - WIDTH_MIN) * tilt - 1) * open;
  out.roundness = 2.0 + 1.4 * tilt;
  out.jaw = tilt < 0.5 ? 1 : 1 - 0.34 * (tilt - 0.5) * 2;
  return out;
}
/** Lip-corner scale at tilt 0 (oo) and tilt 1 (ee). Neutral (1.0) sits at tilt ~0.45. */
export const WIDTH_MIN = 0.9;
export const WIDTH_MAX = 1.12;
