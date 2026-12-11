"use client";
// The still picture of the hosted avatar = a frame captured from the hosted avatar's own video, so picture and
// video are the same face, framing, background and colour grade. The first call that connects captures a frame
// (an idle one: eyes open, mouth closed) and uploads it; every later visit loads it from /api/avatar-frame.
import { useEffect, useState } from "react";
import { VIGYA, type Persona } from "@/lib/persona";

const SIZE = 768; // Simli streams a 768 x 768 square
const EVENT = "tayyari:avatar-frame";
let current: string | null = null;
let checked = false;
let loading: Promise<void> | null = null;

function publish(src: string | null): void {
  current = src;
  checked = true;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

async function load(): Promise<void> {
  try {
    const res = await fetch("/api/avatar-frame");
    publish(res.status === 200 ? URL.createObjectURL(await res.blob()) : null);
  } catch {
    publish(null);
  }
}

/** The captured frame's object URL (null until one exists) and whether the server has been asked yet. */
export function useAvatarFrame(): { src: string | null; checked: boolean } {
  const [, tick] = useState(0);
  useEffect(() => {
    const on = () => tick((n) => n + 1);
    window.addEventListener(EVENT, on);
    if (!checked) (loading ??= load()).catch(() => undefined);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return { src: current, checked };
}

/** The persona's mouth and eye boxes (fractions of the source photo) re-expressed in the video's square frame. */
export function frameBoxes(p: Persona, photoSize = 1024): { mouth: Persona["mouth"]; eyes: Persona["eyes"] } {
  const vf = p.videoFrame;
  if (!vf || !p.eyes) return { mouth: p.mouth, eyes: p.eyes };
  const exSrc = ((p.eyes.left.cx + p.eyes.right.cx) / 2) * photoSize;
  const eySrc = ((p.eyes.left.cy + p.eyes.right.cy) / 2) * photoSize;
  const k = (vf.scale * photoSize) / vf.size;
  const map = (b: { cx: number; cy: number; w: number; h: number }) => ({
    cx: (vf.eyeX + vf.scale * (b.cx * photoSize - exSrc)) / vf.size,
    cy: (vf.eyeY + vf.scale * (b.cy * photoSize - eySrc)) / vf.size,
    w: b.w * k,
    h: b.h * k,
  });
  return { mouth: map(p.mouth), eyes: { left: map(p.eyes.left), right: map(p.eyes.right) } };
}

/** Contrast inside both eye boxes: high when the eyes are open (iris and lashes against skin), low when shut. */
function eyeScore(ctx: CanvasRenderingContext2D, eyes: NonNullable<Persona["eyes"]>): number {
  let score = 0;
  for (const e of [eyes.left, eyes.right]) {
    const w = Math.max(4, Math.round(e.w * SIZE));
    const h = Math.max(4, Math.round(e.h * SIZE));
    const d = ctx.getImageData(Math.round(e.cx * SIZE - w / 2), Math.round(e.cy * SIZE - h / 2), w, h).data;
    let sum = 0;
    let sq = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.3 * d[i]! + 0.59 * d[i + 1]! + 0.11 * d[i + 2]!;
      sum += l;
      sq += l * l;
    }
    score += Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2));
  }
  return score;
}

let capturing = false;

/**
 * Sample the live video for a few seconds while Vigya is silent, keep the frame with the most open eyes, upload it.
 * `silent()` says whether her mouth is at rest. Resolves when done (or gave up); never throws.
 */
export async function captureFrame(video: HTMLVideoElement, silent: () => boolean): Promise<void> {
  if (capturing || current || !checked) return;
  capturing = true;
  try {
    const eyes = frameBoxes(VIGYA).eyes;
    if (!eyes) return;
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let best: { score: number; blob: Blob } | null = null;
    let taken = 0;
    for (let tries = 0; tries < 24 && taken < 6; tries++) {
      await new Promise((r) => setTimeout(r, 250));
      if (!video.videoWidth || video.readyState < 2 || !silent()) continue;
      // the video is square; draw it whole
      ctx.drawImage(video, 0, 0, SIZE, SIZE);
      const score = eyeScore(ctx, eyes);
      taken++;
      if (!best || score > best.score) {
        const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/jpeg", 0.9));
        if (blob) best = { score, blob };
      }
    }
    if (!best || taken < 3) return;
    const res = await fetch("/api/avatar-frame", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: best.blob });
    if (res.ok) {
      const j = (await res.json()) as { stored?: boolean };
      if (j.stored) publish(URL.createObjectURL(best.blob));
      else await load(); // someone stored one first: use theirs so everyone sees the same picture
    }
  } catch {
    /* capture is best effort */
  } finally {
    capturing = false;
  }
}
