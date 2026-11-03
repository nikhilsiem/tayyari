import { describe, expect, it } from "vitest";
import { CHUNK_SAMPLES, PcmChunker, StreamResampler, floatToPcm16 } from "./pcm-stream";
import { resample } from "./wav";

const sine = (n: number, rate: number, hz = 440) => Float32Array.from({ length: n }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / rate));

function streamAll(rs: StreamResampler, sig: Float32Array, block: number): Float32Array {
  const parts: Float32Array[] = [];
  for (let o = 0; o < sig.length; o += block) parts.push(rs.push(sig.subarray(o, o + block)));
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Float32Array(total);
  let k = 0;
  for (const p of parts) {
    out.set(p, k);
    k += p.length;
  }
  return out;
}

describe("floatToPcm16", () => {
  it("scales and clips", () => {
    expect(Array.from(floatToPcm16(Float32Array.from([0, 1, -1, 2, -2, 0.5])))).toEqual([0, 32767, -32768, 32767, -32768, 16384]);
  });
});

describe("StreamResampler", () => {
  it("passes 16 kHz through untouched", () => {
    const rs = new StreamResampler(16000);
    const x = sine(320, 16000);
    expect(Array.from(rs.push(x))).toEqual(Array.from(x));
  });
  it("48 kHz -> 16 kHz in 20 ms mic frames yields exactly one third of the samples", () => {
    const rs = new StreamResampler(48000);
    const out = streamAll(rs, sine(48000, 48000), 960);
    expect(out.length).toBe(16000);
  });
  it("44.1 kHz input does not drift over a long stream (fractional phase is carried)", () => {
    const rs = new StreamResampler(44100);
    const n = 44100 * 10;
    const out = streamAll(rs, sine(n, 44100), 882); // 20 ms frames
    expect(Math.abs(out.length - 160000)).toBeLessThanOrEqual(1);
  });
  it("matches one-shot resampling regardless of how the input is split", () => {
    const sig = sine(44100, 44100, 300);
    const whole = resample(sig, 44100, 16000);
    for (const block of [128, 882, 1024, 4410]) {
      const streamed = streamAll(new StreamResampler(44100), sig, block);
      const n = Math.min(streamed.length, whole.length);
      expect(Math.abs(streamed.length - whole.length)).toBeLessThanOrEqual(1);
      let maxDiff = 0;
      for (let i = 0; i < n; i++) maxDiff = Math.max(maxDiff, Math.abs(streamed[i]! - whole[i]!));
      expect(maxDiff).toBeLessThan(1e-5);
    }
  });
  it("upsamples 8 kHz to 16 kHz by interpolation without dropping samples", () => {
    const rs = new StreamResampler(8000);
    const out = streamAll(rs, Float32Array.from([0, 1, 0, -1, 0, 1, 0, -1]), 3);
    expect(out.length).toBeGreaterThanOrEqual(14);
    expect(out[1]).toBeCloseTo(0.5, 5);
  });
  it("reset forgets the carried samples", () => {
    const rs = new StreamResampler(48000);
    rs.push(sine(100, 48000));
    rs.reset();
    expect(rs.push(sine(960, 48000)).length).toBe(320);
  });
});

describe("PcmChunker", () => {
  it("emits exact 40 ms frames and keeps the remainder in order", () => {
    expect(CHUNK_SAMPLES).toBe(640);
    const c = new PcmChunker();
    const src = Int16Array.from({ length: 2000 }, (_, i) => i);
    const frames = [...c.push(src.subarray(0, 300)), ...c.push(src.subarray(300, 1500)), ...c.push(src.subarray(1500))];
    expect(frames).toHaveLength(3);
    for (const f of frames) expect(f.length).toBe(640);
    const rest = c.flush()!;
    expect(rest.length).toBe(2000 - 3 * 640);
    const joined = [...frames.flatMap((f) => Array.from(f)), ...Array.from(rest)];
    expect(joined).toEqual(Array.from(src));
    expect(c.flush()).toBeNull();
  });
  it("returns frames that own their memory", () => {
    const c = new PcmChunker(4);
    const [f] = c.push(Int16Array.from([1, 2, 3, 4, 5]));
    expect(f!.buffer.byteLength).toBe(8);
  });
  it("reset drops pending samples", () => {
    const c = new PcmChunker(4);
    c.push(Int16Array.from([1, 2]));
    c.reset();
    expect(c.flush()).toBeNull();
  });
});
