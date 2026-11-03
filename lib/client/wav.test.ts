import { describe, expect, it } from "vitest";
import { concatFloat32, encodeWav, resample } from "./wav";

describe("WAV encoder", () => {
  it("writes a valid 16 kHz mono 16-bit header and clamps samples", () => {
    const buf = encodeWav(Float32Array.from([0, 0.5, -0.5, 1, -1, 2]), 16000);
    const v = new DataView(buf);
    const str = (o: number, n: number) => String.fromCharCode(...new Uint8Array(buf, o, n));
    expect(buf.byteLength).toBe(44 + 12);
    expect(str(0, 4)).toBe("RIFF");
    expect(v.getUint32(4, true)).toBe(36 + 12);
    expect(str(8, 4)).toBe("WAVE");
    expect(str(12, 4)).toBe("fmt ");
    expect(v.getUint16(20, true)).toBe(1);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint32(28, true)).toBe(32000);
    expect(v.getUint16(34, true)).toBe(16);
    expect(str(36, 4)).toBe("data");
    expect(v.getUint32(40, true)).toBe(12);
    const pcm = Array.from({ length: 6 }, (_, i) => v.getInt16(44 + i * 2, true));
    expect(pcm).toEqual([0, 16383, -16384, 32767, -32768, 32767]);
  });
  it("resamples 48 kHz to 16 kHz (length, DC level and a 440 Hz tone preserved)", () => {
    const n = 48000;
    const dc = resample(new Float32Array(n).fill(0.25), 48000, 16000);
    expect(dc.length).toBe(16000);
    expect(dc.every((x) => Math.abs(x - 0.25) < 1e-6)).toBe(true);
    const tone = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / 48000));
    const out = resample(tone, 48000, 16000);
    const rms = Math.sqrt(out.reduce((s, x) => s + x * x, 0) / out.length);
    expect(rms).toBeGreaterThan(0.65);
    expect(rms).toBeLessThan(0.72);
  });
  it("upsamples and concatenates", () => {
    expect(resample(Float32Array.from([0, 1]), 8000, 16000).length).toBe(4);
    expect(Array.from(concatFloat32([Float32Array.of(1), Float32Array.of(2, 3)]))).toEqual([1, 2, 3]);
  });
});
