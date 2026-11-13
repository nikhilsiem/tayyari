// Pure audio helpers for the Simli path: decoded TTS (any sample rate) -> PCM16 16 kHz mono in the chunk
// size the SDK's own worklet uses, plus a loudness envelope for the avatar's lip level / aura.
// Unit-tested in simli.test.ts. Reuses the mic path's resampler (pcm-stream.ts).
import { floatToPcm16, PcmChunker, StreamResampler } from "./pcm-stream";

/** Simli wants 16-bit PCM, 16 kHz, mono (simli-client README: sendAudioData). */
export const SIMLI_PCM_RATE = 16000;
/** 3000 samples = 187.5 ms: the same chunk the SDK's own listenToAudioElement worklet sends. */
export const SIMLI_CHUNK_SAMPLES = 3000;

/** Mix channels to mono. */
export function toMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0]!;
  const n = channels[0]?.length ?? 0;
  const out = new Float32Array(n);
  for (const c of channels) for (let i = 0; i < n; i++) out[i]! += c[i]! / channels.length;
  return out;
}

/** Decoded audio (mono Float32 at `rate`) -> Int16 16 kHz. */
export function toSimliPcm(samples: Float32Array, rate: number): Int16Array {
  const rs = new StreamResampler(rate, SIMLI_PCM_RATE);
  return floatToPcm16(rs.push(samples));
}

/** Cut PCM16 into SDK-sized chunks (the last one may be shorter) as the byte views sendAudioData takes. */
export function chunkForSimli(pcm: Int16Array, size = SIMLI_CHUNK_SAMPLES): Uint8Array[] {
  const ch = new PcmChunker(size);
  const parts = ch.push(pcm);
  const tail = ch.flush();
  if (tail) parts.push(tail);
  // Int16Array -> its little-endian bytes (every browser we target is little-endian; the SDK does the same).
  return parts.map((p) => new Uint8Array(p.buffer, p.byteOffset, p.byteLength));
}

export const pcmDurationMs = (samples: number) => (samples / SIMLI_PCM_RATE) * 1000;

/** RMS loudness of Int16 samples [from, to) mapped to the 0..1 mouth level the rest of the app uses. */
export function pcmLevel(pcm: Int16Array, from: number, to: number): number {
  const a = Math.max(0, from);
  const b = Math.min(pcm.length, to);
  if (b <= a) return 0;
  let sum = 0;
  for (let i = a; i < b; i++) sum += (pcm[i]! / 32768) ** 2;
  const rms = Math.sqrt(sum / (b - a));
  return Math.min(1, Math.max(0, (rms - 0.01) * 5)); // same mapping as ServerSpeaker.level()
}
