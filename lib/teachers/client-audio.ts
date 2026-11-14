"use client";
// Browser side of recording upload: decode any audio (or the sound of a video) the browser can play, turn it into
// 16 kHz mono, and cut it into slices small enough to send (about 3.5 MB each as WAV).
export const SLICE_SECONDS = 110;
export const RATE = 16000;

/** 16-bit PCM WAV bytes for mono float samples. */
export function encodeWav(samples: Float32Array, rate = RATE): Uint8Array {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const w = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  out.setUint32(4, 36 + samples.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, rate, true);
  out.setUint32(28, rate * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  w(36, "data");
  out.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i]!)) * 0x7fff, true);
  return new Uint8Array(out.buffer);
}

/** Slices of at most `seconds`, at pauses where possible (the quietest moment in the last 6 s of each slice). */
export function sliceAtPauses(pcm: Float32Array, seconds = SLICE_SECONDS, rate = RATE): Float32Array[] {
  const max = seconds * rate;
  const out: Float32Array[] = [];
  let start = 0;
  while (start < pcm.length) {
    let end = Math.min(pcm.length, start + max);
    if (end < pcm.length) {
      const win = Math.round(0.05 * rate);
      let best = end;
      let bestE = Infinity;
      for (let p = end - 6 * rate; p < end - win; p += win) {
        let e = 0;
        for (let i = p; i < p + win; i++) e += Math.abs(pcm[i]!);
        if (e < bestE) (bestE = e), (best = p + win);
      }
      end = best;
    }
    out.push(pcm.subarray(start, end));
    start = end;
  }
  return out;
}

export async function decodeToMono16k(file: File): Promise<Float32Array> {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(await file.arrayBuffer());
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * RATE)), RATE);
    const src = off.createBufferSource();
    src.buffer = audio;
    src.connect(off.destination);
    src.start();
    return (await off.startRendering()).getChannelData(0);
  } finally {
    void ctx.close();
  }
}
