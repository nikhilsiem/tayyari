import { describe, expect, it } from "vitest";
import { encodeWav, sliceAtPauses } from "./client-audio";

describe("client audio helpers", () => {
  it("writes a valid 16 kHz mono WAV header", () => {
    const wav = encodeWav(new Float32Array(1600));
    const v = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint32(40, true)).toBe(3200);
    expect(wav.length).toBe(44 + 3200);
  });
  it("cuts long audio into slices under the limit at a quiet spot, losing nothing", () => {
    const rate = 16000;
    const pcm = new Float32Array(rate * 250).fill(0.5);
    const quiet = rate * 105; // a pause inside the last 6 s before the 110 s mark
    pcm.fill(0, quiet, quiet + rate * 0.3);
    const slices = sliceAtPauses(pcm, 110, rate);
    expect(slices.length).toBe(3);
    expect(slices.every((s) => s.length <= 110 * rate)).toBe(true);
    expect(slices.reduce((n, s) => n + s.length, 0)).toBe(pcm.length);
    expect(Math.abs(slices[0]!.length - quiet)).toBeLessThan(rate); // cut near the pause
  });
});
