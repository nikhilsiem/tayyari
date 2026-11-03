// Pure helpers for streaming mic audio to the voice relay: a stateful resampler (the mic runs at
// 44.1/48 kHz, Sarvam wants 16 kHz), float -> PCM16, and a chunker that cuts the stream into
// fixed-size frames. Unit-tested in pcm-stream.test.ts.

export const STREAM_RATE = 16000;
/** 40 ms of 16 kHz audio per WebSocket frame (50 frames/s would be 20 ms; 40 ms halves the overhead). */
export const CHUNK_MS = 40;
export const CHUNK_SAMPLES = (STREAM_RATE * CHUNK_MS) / 1000;

/** Float32 [-1, 1] -> little-endian-ready Int16 (clipped). */
export function floatToPcm16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]!));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

/**
 * Streaming resampler: feed arbitrary-sized blocks, get the same samples as resampling the whole
 * signal at once (box filter when downsampling, linear interpolation when upsampling). Keeps a
 * fractional phase between calls, so 44.1 kHz input does not drift.
 */
export class StreamResampler {
  private buf = new Float32Array(0);
  /** Absolute input index of buf[0], and how many output samples were produced so far. */
  private base = 0;
  private outIndex = 0;
  readonly ratio: number;

  constructor(
    readonly inRate: number,
    readonly outRate = STREAM_RATE,
  ) {
    this.ratio = inRate / outRate;
  }

  reset(): void {
    this.buf = new Float32Array(0);
    this.base = 0;
    this.outIndex = 0;
  }

  /** Window boundaries use integer arithmetic (k * in / out), so there is no float drift on 44.1 kHz. */
  push(input: Float32Array): Float32Array {
    if (this.inRate === this.outRate) return input.slice();
    const b = new Float32Array(this.buf.length + input.length);
    b.set(this.buf, 0);
    b.set(input, this.buf.length);
    const { inRate, outRate } = this;
    const out: number[] = [];
    if (inRate > outRate) {
      for (;;) {
        const startAbs = Math.floor((this.outIndex * inRate) / outRate);
        const endAbs = Math.max(startAbs + 1, Math.floor(((this.outIndex + 1) * inRate) / outRate));
        const start = startAbs - this.base;
        const end = endAbs - this.base;
        if (end > b.length) break; // window not complete yet
        let sum = 0;
        for (let j = start; j < end; j++) sum += b[j]!;
        out.push(sum / (end - start));
        this.outIndex++;
      }
    } else {
      for (;;) {
        const num = this.outIndex * inRate;
        const jAbs = Math.floor(num / outRate);
        const j = jAbs - this.base;
        if (j + 1 >= b.length) break; // needs the next sample to interpolate
        const f = (num % outRate) / outRate;
        out.push(b[j]! * (1 - f) + b[j + 1]! * f);
        this.outIndex++;
      }
    }
    const nextAbs = Math.floor((this.outIndex * inRate) / outRate);
    const consumed = Math.min(b.length, Math.max(0, nextAbs - this.base));
    this.buf = b.slice(consumed);
    this.base += consumed;
    return Float32Array.from(out);
  }
}

/** Cuts a PCM16 stream into frames of exactly `size` samples; `flush()` returns the remainder. */
export class PcmChunker {
  private pending = new Int16Array(0);

  constructor(readonly size = CHUNK_SAMPLES) {}

  reset(): void {
    this.pending = new Int16Array(0);
  }

  push(samples: Int16Array): Int16Array[] {
    const all = new Int16Array(this.pending.length + samples.length);
    all.set(this.pending, 0);
    all.set(samples, this.pending.length);
    const frames: Int16Array[] = [];
    let o = 0;
    for (; o + this.size <= all.length; o += this.size) frames.push(all.slice(o, o + this.size));
    this.pending = all.slice(o);
    return frames;
  }

  flush(): Int16Array | null {
    if (!this.pending.length) return null;
    const rest = this.pending;
    this.pending = new Int16Array(0);
    return rest;
  }
}
