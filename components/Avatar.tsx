"use client";
// Photo-style talking avatar. Draws the persona portrait on a <canvas> and animates it:
//  - jaw: the strip below the mouth line is redrawn in vertical columns, each pushed down by a
//    bell-shaped amount (full under the mouth, zero at the cheeks), so there are no side seams;
//    the chin moves with the jaw and the neck below it is compressed back to its original edge.
//  - mouth shape: width and roundness follow the audio's spectral tilt (oo/oh round and narrow, ee wide).
//    The band around the lips is first warped horizontally (a zero-sum stretch, so its outer edges do not
//    move), then the jaw warp above runs on that result.
//  - mouth interior: a dark lens (with teeth and tongue hints) painted on a small layer, then composited.
//  - eyes: natural blinks (the lid strip is stretched down over the eye), and gaze: the iris region is
//    shifted a pixel or two inside a soft elliptical mask.
//  - brows: a raise that translates the brow band and stretches the skin between it and the eye.
//  - head: breathing, idle sway, nods on stressed syllables, attentive micro-nods, thinking tilt.
// Behaviour lives in lib/client/avatar-motion.ts (state machine) and avatar-voice.ts (mouth shape).
// The draw loop allocates nothing: typed arrays and offscreen canvases are made once per portrait.
// Works with any image the browser can decode (svg, jpg, png, webp).
import { useEffect, useRef, type RefObject } from "react";
import { AvatarMotion, seededRandom, type MotionState } from "@/lib/client/avatar-motion";
import { shapeFromTilt, spectralTilt, type MouthShape } from "@/lib/client/avatar-voice";
import { getVigyaAnalyser } from "@/lib/client/vigya-analyser";
import type { Box } from "@/lib/persona";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

/** Dev/test overrides (avatar lab, Playwright): pin parts of the pose. */
export interface AvatarFreeze {
  blink?: number;
  gazeX?: number;
  gazeY?: number;
  brow?: number;
  nod?: number;
  /** Mouth shape tilt 0 (oo) .. 1 (ee). */
  tilt?: number;
}

export interface AvatarProps {
  portrait: string;
  mouth: Box;
  eyes?: { left: Box; right: Box };
  /** Mouth openness 0..1 (prop). Ignored when levelRef is given. */
  level?: number;
  /** Mouth openness 0..1 updated at audio rate without React re-renders. */
  levelRef?: RefObject<number>;
  /** Student mic level 0..1 (attentive micro-nods while they speak). */
  userLevelRef?: RefObject<number>;
  /** Mouth shape tilt 0..1, overriding the one measured from the audio spectrum. */
  shapeRef?: RefObject<number>;
  /** The sentence Vigya is saying now: a new value blinks, and a question raises the brows. */
  captionRef?: RefObject<string>;
  state?: AvatarState;
  /** Draw calibration boxes (avatar lab). */
  showGuides?: boolean;
  /** Extra zoom on the face beyond cover-fit (default 1.15). */
  zoom?: number;
  /** "center": plain centred cover-fit of the whole picture at `zoom` (default 1), exactly like a <video> with object-fit: cover, so a hosted-avatar video can replace the picture without the face jumping. Default "face". */
  fit?: "face" | "center";
  /**
   * How the hosted avatar's square video frames the picture (measured from a live call): the video is `size` px
   * wide, shows the picture at `scale` video px per picture px, with the eye midpoint at (eyeX, eyeY) in video px.
   * With fit="center" the picture is drawn into that same frame and the frame is cover-fitted like the <video>.
   */
  videoFrame?: { size: number; scale: number; eyeX: number; eyeY: number };
  /** false: the eyelids never close (gaze, head and mouth still move). Used while the hosted video is not live. */
  blinks?: boolean;
  /** Force a blink now (avatar lab): increment to trigger. */
  blinkSignal?: number;
  /** Stop drawing (the hosted avatar's video is covering this one). */
  paused?: boolean;
  /** Publish the pose each frame on window.__avatarProbe (tests). */
  probe?: boolean;
  /** Test mode: no rAF; window.__avatarSim.step(ms) advances a virtual clock. `seed` makes it repeatable. */
  sim?: { seed: number };
  freeze?: AvatarFreeze;
  className?: string;
  alt?: string;
}

declare global {
  interface Window {
    __avatarProbe?: Record<string, number>;
    __avatarSim?: { step(ms: number): void; now(): number };
  }
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

async function loadSource(url: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const nw = img.naturalWidth || 800;
  const nh = img.naturalHeight || 1000;
  const isSvg = /\.svg(\?|$)/i.test(url) || url.startsWith("data:image/svg");
  const long = Math.max(nw, nh);
  const target = isSvg ? 1400 : Math.min(1600, long);
  const k = target / long;
  const c = document.createElement("canvas");
  c.width = Math.round(nw * k);
  c.height = Math.round(nh * k);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* ------------------------------------------------------------------------------------------ */
/* Per-portrait scratch: offscreen canvases and typed arrays, built once, reused every frame    */
/* ------------------------------------------------------------------------------------------ */

const MAX_COLS = 240;
const BROW_COLS = 14;
const BLINK_COLS = 40;
const STRIPS = 32; // horizontal strips of the mouth-width prepass
// Piece edges of the mouth-width prepass in units of the half band width, and the share of the stretch each
// piece gets (centre pieces stretch, shoulders compress; weights sum to zero so the band's edges stay put).
const PIECE_EDGES = [-1, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 1];
const PIECE_GAIN = [-0.47, -0.12, 0.53, 0.53, 0.53, 0.53, -0.12, -0.47];
const GAIN_AT_CORNER = 0.53;

// Gaze amplitude (fractions of the eye box) for a gaze value of 1, and the brow raise at brow = 1.
const GAZE_AMP_X = 0.06;
const GAZE_AMP_Y = 0.11;
const BROW_RAISE = 0.22;

interface Scratch {
  src: HTMLCanvasElement;
  mouthKey: string;
  // mouth
  band: HTMLCanvasElement;
  bctx: CanvasRenderingContext2D;
  layer: HTMLCanvasElement;
  lctx: CanvasRenderingContext2D;
  texInterior: HTMLCanvasElement;
  texTeeth: HTMLCanvasElement;
  texTongue: HTMLCanvasElement;
  gapTop: Float32Array;
  gapBot: Float32Array;
  blurCss: string;
  // eyes
  eyeKey: string;
  eyeCv: HTMLCanvasElement[];
  eyeCtx: CanvasRenderingContext2D[];
  eyeMask: HTMLCanvasElement[];
  /** Average lid skin colour above each eye (veil for the closed lid). */
  lidRgb: string[];
  blinkY: Float32Array;
}

function mk(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d")!];
}

function makeScratch(src: HTMLCanvasElement): Scratch {
  const [band, bctx] = mk(8, 8);
  const [layer, lctx] = mk(8, 8);
  // Interior shading, drawn "source-atop" the dark lens so it keeps the lens's soft edge.
  const [texInterior, ti] = mk(4, 64);
  let g = ti.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "rgba(40,14,12,1)");
  g.addColorStop(0.5, "rgba(24,7,7,1)");
  g.addColorStop(1, "rgba(76,28,26,1)");
  ti.fillStyle = g;
  ti.fillRect(0, 0, 4, 64);
  const [texTeeth, tt] = mk(4, 64);
  g = tt.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "rgba(236,228,218,1)");
  g.addColorStop(1, "rgba(236,228,218,0)");
  tt.fillStyle = g;
  tt.fillRect(0, 0, 4, 64);
  const [texTongue, tg] = mk(64, 64);
  const rg = tg.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(140,58,54,1)");
  rg.addColorStop(1, "rgba(140,58,54,0)");
  tg.fillStyle = rg;
  tg.fillRect(0, 0, 64, 64);
  return {
    src,
    mouthKey: "",
    band,
    bctx,
    layer,
    lctx,
    texInterior,
    texTeeth,
    texTongue,
    gapTop: new Float32Array(MAX_COLS),
    gapBot: new Float32Array(MAX_COLS),
    blurCss: "none",
    eyeKey: "",
    eyeCv: [],
    eyeCtx: [],
    eyeMask: [],
    lidRgb: [],
    blinkY: new Float32Array(BLINK_COLS + 1),
  };
}

/** (Re)size the mouth band/layer for this portrait's mouth box. Runs only when the box changes. */
function prepareMouth(sc: Scratch, m: Box): void {
  const iw = sc.src.width;
  const ih = sc.src.height;
  const key = `${iw}x${ih}:${m.cx},${m.cy},${m.w},${m.h}`;
  if (key === sc.mouthKey) return;
  sc.mouthKey = key;
  const mw = m.w * iw;
  const mh = m.h * ih;
  const jw = mw * 2.3;
  const w = Math.ceil(jw) + 4;
  const h = Math.ceil(mh * 1.3 + mh * 5) + 4;
  sc.band.width = sc.layer.width = w;
  sc.band.height = sc.layer.height = h;
  sc.blurCss = `blur(${(Math.round(Math.max(0.6, mh * 0.05) * 4) / 4).toFixed(2)}px)`;
}

/** (Re)build the eye gaze layers: a small canvas per eye and its feathered elliptical mask. */
function prepareEyes(sc: Scratch, eyes: { left: Box; right: Box } | undefined): void {
  const iw = sc.src.width;
  const ih = sc.src.height;
  const key = eyes ? `${iw}x${ih}:${eyes.left.cx},${eyes.left.cy},${eyes.left.w},${eyes.left.h}:${eyes.right.cx},${eyes.right.cy},${eyes.right.w},${eyes.right.h}` : "";
  if (key === sc.eyeKey) return;
  sc.eyeKey = key;
  sc.eyeCv = [];
  sc.eyeCtx = [];
  sc.eyeMask = [];
  sc.lidRgb = [];
  if (!eyes) return;
  for (const e of [eyes.left, eyes.right]) {
    const w = Math.ceil(e.w * iw * 1.0) + 2;
    const h = Math.ceil(e.h * ih * 1.25) + 2;
    const [cv, cx] = mk(w, h);
    const [mask, mx] = mk(w, h);
    // Opaque in the middle of the eye opening, fading to nothing before the lids: the shifted iris never
    // drags the lid line with it.
    mx.translate(w / 2, h / 2);
    mx.scale(w / 2, h / 2);
    const rg = mx.createRadialGradient(0, 0, 0, 0, 0, 1);
    rg.addColorStop(0, "rgba(0,0,0,1)");
    rg.addColorStop(0.5, "rgba(0,0,0,1)");
    rg.addColorStop(0.9, "rgba(0,0,0,0)");
    mx.fillStyle = rg;
    mx.fillRect(-1, -1, 2, 2);
    // Closed-lid colour: halfway between the (shadowed, often made-up) lid skin above the lash line and the
    // cheek skin below the eye, so a closed lid is lighter than the open fold but still the same person's skin.
    try {
      const ex = e.cx * iw;
      const ey = e.cy * ih;
      const gw = Math.max(2, Math.round(e.w * iw * 0.5));
      const gh = Math.max(2, Math.round(e.h * ih * 0.22));
      const c2d = sc.src.getContext("2d")!;
      const mean = (y: number) => {
        const d = c2d.getImageData(Math.round(ex - gw / 2), Math.round(y), gw, gh).data;
        const m = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) (m[0]! += d[i]!), (m[1]! += d[i + 1]!), (m[2]! += d[i + 2]!);
        return m.map((v) => (v * 4) / d.length);
      };
      const lid = mean(ey - e.h * ih * 0.62);
      const cheek = mean(ey + e.h * ih * 2.2);
      sc.lidRgb.push(lid.map((v, k) => Math.round(v * 0.5 + cheek[k]! * 0.5)).join(","));
    } catch {
      sc.lidRgb.push("180,125,100");
    }
    sc.eyeCv.push(cv);
    sc.eyeCtx.push(cx);
    sc.eyeMask.push(mask);
  }
}

export default function Avatar(props: AvatarProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const scratchRef = useRef<Scratch | null>(null);
  const motionRef = useRef<AvatarMotion | null>(null);
  const blinkSeen = useRef(props.blinkSignal);

  // Load / reload the portrait.
  useEffect(() => {
    let alive = true;
    scratchRef.current = null;
    loadSource(props.portrait)
      .then((c) => alive && (scratchRef.current = makeScratch(c)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [props.portrait]);

  // Size the backing store to CSS size x devicePixelRatio.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3); // 3x phones get a sharp face; the frame is one drawImage
      const r = wrap.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Render loop.
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const rmq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduce = rmq?.matches ?? false;
    const onRm = () => (reduce = rmq?.matches ?? false);
    rmq?.addEventListener?.("change", onRm);
    const simSeed = propsRef.current.sim?.seed;
    const motion = (motionRef.current = new AvatarMotion(simSeed !== undefined ? seededRandom(simSeed) : Math.random));
    const slow = (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 2;

    let raf = 0;
    let started = false;
    let last = 0;
    let lastDraw = 0;
    let L = 0; // smoothed level
    let costEma = slow ? 10 : 3; // ms per drawn frame
    let capped = slow; // draw at most ~30 fps
    let tiltS = 0.45; // smoothed spectral tilt
    let tiltHold = 0.45;
    let lastCaption = "";
    let mouthDrop = 0;
    const shape: MouthShape = { width: 1, roundness: 2.7, jaw: 1 };
    let freq: Float32Array<ArrayBuffer> | null = null;
    const probe: Record<string, number> = {};
    const guideEyes: Box[] = [];

    const frame = (now: number) => {
      const p = propsRef.current;
      if (!p.sim) raf = requestAnimationFrame(frame);
      if (p.paused) {
        last = now;
        return;
      }
      const sc = scratchRef.current;
      if (!sc) return;
      // ~30 fps cap on slow devices (measured: a frame that costs over 11 ms on average cannot hold 60).
      if (capped && !p.sim && now - lastDraw < 30) return;
      const t0 = performance.now();
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      lastDraw = now;
      const t = now / 1000;
      if (!started) {
        started = true;
        motion.start(t);
      }

      const src = sc.src;
      const W = canvas.width;
      const H = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // ---- Inputs ----
      const fz = p.freeze;
      const raw = clamp(p.levelRef ? (p.levelRef.current ?? 0) : (p.level ?? 0));
      const tau = raw > L ? 0.03 : 0.085;
      L += (raw - L) * (1 - Math.exp(-dt / tau));
      if (L < 0.002) L = 0;
      const speaking = p.state === "speaking" || L > 0.02;
      const state: MotionState = p.state ?? "idle";
      if (p.blinkSignal !== blinkSeen.current) {
        blinkSeen.current = p.blinkSignal;
        motion.blinkNow(t);
      }
      const cap = p.captionRef?.current ?? "";
      if (cap !== lastCaption) {
        lastCaption = cap;
        if (cap) motion.sentence(cap, t);
      }
      motion.update(t, dt, { state, level: L, userLevel: p.userLevelRef?.current ?? 0, reduce });
      const blink = p.blinks === false ? 0 : fz?.blink ?? motion.blink;
      const gazeX = clamp(fz?.gazeX ?? motion.gazeX + motion.driftX, -1.2, 1.2);
      const gazeY = clamp(fz?.gazeY ?? motion.gazeY + motion.driftY, -1.2, 1.2);
      const brow = fz?.brow ?? motion.brow;
      const nod = fz?.nod ?? motion.nod;

      // ---- Mouth shape from the spectrum (or a synthetic vowel wobble when there is no audio to read) ----
      let tiltTarget = tiltHold;
      if (fz?.tilt !== undefined) tiltTarget = fz.tilt;
      else if (p.shapeRef) tiltTarget = clamp(p.shapeRef.current ?? 0.45);
      else if (L > 0.05) {
        const an = getVigyaAnalyser();
        if (an && speaking) {
          if (!freq || freq.length !== an.frequencyBinCount) freq = new Float32Array(an.frequencyBinCount);
          an.getFloatFrequencyData(freq);
          const tl = spectralTilt(freq, an.context.sampleRate);
          tiltTarget = tl >= 0 ? tl : tiltHold;
        } else {
          tiltTarget = 0.45 + 0.35 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1);
        }
      } else tiltTarget = 0.45; // relax to neutral between words
      tiltHold = tiltTarget;
      tiltS += (tiltTarget - tiltS) * (1 - Math.exp(-dt / (reduce ? 0.2 : 0.07)));
      const lvl = clamp(L * 1.1);
      shapeFromTilt(tiltS, lvl, shape);

      // ---- Head motion ----
      const breath = reduce ? 0 : Math.sin((t * 2 * Math.PI) / 4.2);
      const bob = reduce ? 0 : breath * 0.0035 * H + nod * 0.0065 * H;
      const scaleB = 1 + (reduce ? 0 : breath * 0.004 + nod * 0.0015);
      const rot = reduce ? 0 : motion.tilt + motion.swayRot + nod * 0.004;
      const sway = reduce ? 0 : motion.swayX * W;

      const iw = src.width;
      const ih = src.height;
      const m = p.mouth;
      const eyes = p.eyes;
      prepareMouth(sc, m);
      prepareEyes(sc, eyes);
      const fx = m.cx;
      const fy = eyes ? (eyes.left.cy + m.cy) / 2 : m.cy - 0.08;
      const centered = p.fit === "center";
      const vf = centered ? p.videoFrame : undefined;
      // video-frame mode: the picture is placed inside the video's square, which is cover-fitted into the stage
      const vsc = vf ? Math.max(W, H) / vf.size : 1;
      const eyeFx = eyes ? (eyes.left.cx + eyes.right.cx) / 2 : fx;
      const eyeFy = eyes ? (eyes.left.cy + eyes.right.cy) / 2 : fy;
      const s = vf ? vf.scale * vsc : Math.max(W / iw, H / ih) * (centered ? Math.max(1, p.zoom ?? 1) : Math.max(1.02, p.zoom ?? 1.15));
      let ox = vf ? (W - vf.size * vsc) / 2 + (vf.eyeX - eyeFx * iw * vf.scale) * vsc : centered ? (W - iw * s) / 2 : W / 2 - fx * iw * s;
      let oy = vf ? (H - vf.size * vsc) / 2 + (vf.eyeY - eyeFy * ih * vf.scale) * vsc : centered ? (H - ih * s) / 2 : H * 0.5 - fy * ih * s;
      if (!centered) {
        ox = clamp(ox, W - iw * s, 0);
        oy = clamp(oy, H - ih * s, 0);
      }

      ctx.translate(W / 2, H * 0.95);
      ctx.rotate(rot);
      ctx.scale(scaleB, scaleB);
      ctx.translate(-W / 2 + sway, -H * 0.95 + bob);
      ctx.translate(ox, oy);
      ctx.scale(s, s);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, 0, 0);

      // ---- Mouth ----
      const mx = m.cx * iw;
      const my = m.cy * ih;
      const mw = m.w * iw;
      const mh = m.h * ih;
      const jitter = speaking && !reduce ? 1 + 0.06 * Math.sin(t * 23) : 1;
      const drop = lvl * mh * 0.85 * jitter * shape.jaw;
      const lift = drop * 0.12;
      mouthDrop = drop;
      if (drop > 0.15) {
        const hwBase = mw * 0.5 * (0.92 - 0.1 * lvl);
        const jw = mw * 2.3;
        const x0 = mx - jw / 2;
        const ulH = mh * 1.3;
        const chinH = mh * 2.9;
        const jawH = mh * 5.0;
        const bandY0 = Math.round(my - ulH);
        const wsx = shape.width;
        const needX = Math.abs(wsx - 1) > 0.004;
        let S: HTMLCanvasElement = src;
        const bx0 = Math.round(x0); // the band's left edge in source coordinates
        let syOff = 0; // band-space y offset of source coordinates (0 when reading the photo directly)
        const hw = hwBase * wsx;

        // 0) Horizontal mouth-width prepass into `band`: thin strips, each stretched about the centre line by
        //    an amount that fades to nothing at the top of the upper lip and at the chin, with a zero-sum
        //    profile so the band's left/right edges map to themselves (no seams against the untouched face).
        if (needX) {
          const bctx = sc.bctx;
          const bw = sc.band.width;
          const bh = sc.band.height;
          const Hh = jw / 2;
          bctx.imageSmoothingEnabled = true;
          bctx.drawImage(src, bx0, bandY0, bw, bh, 0, 0, bw, bh); // base: no holes at piece seams
          const zoneH = Math.round(ulH + chinH);
          for (let k = 0; k < STRIPS; k++) {
            const y0 = bandY0 + Math.round((k * zoneH) / STRIPS);
            const y1 = bandY0 + Math.round(((k + 1) * zoneH) / STRIPS);
            if (y1 <= y0) continue;
            const yy = ((y0 + y1) / 2 - my) / mh; // in lip heights, 0 = lip line
            const vw = smooth(-1.3, -0.3, yy) * (1 - smooth(0.9, 2.7, yy));
            const d = ((wsx - 1) * vw) / GAIN_AT_CORNER;
            let dest = x0 - bx0; // band-space x where this strip's first piece lands
            for (let j = 0; j < PIECE_GAIN.length; j++) {
              const sw = (PIECE_EDGES[j + 1]! - PIECE_EDGES[j]!) * Hh;
              const dw = sw * (1 + d * PIECE_GAIN[j]!);
              bctx.drawImage(src, mx + PIECE_EDGES[j]! * Hh, y0, sw, y1 - y0, dest, y0 - bandY0, dw + 0.75, y1 - y0);
              dest += dw;
            }
          }
          S = sc.band;
          syOff = bandY0;
        }

        // 1) Vertical jaw warp (columns of about 2.4 source px): upper lip lifted a little, lips + chin move down
        //    with the jaw, the neck strip below is compressed back to its original edge.
        const N = Math.max(40, Math.min(MAX_COLS, Math.round(jw / 2.4)));
        const cw = jw / N;
        const pe = shape.roundness;
        const gapTop = sc.gapTop;
        const gapBot = sc.gapBot;
        let first = -1;
        let lastI = -1;
        for (let i = 0; i < N; i++) {
          const cx0 = x0 + i * cw;
          const u = Math.abs((cx0 + cw / 2 - mx) / (jw / 2));
          const f = 1 - smooth(0.36, 1, u);
          const d = drop * f;
          const l = lift * f;
          const um = Math.abs(cx0 + cw / 2 - mx) / hw;
          const k = um >= 1 ? 0 : 1 - Math.pow(um, pe);
          const mid = my + (d - l) / 2;
          const half = ((d + l) / 2) * k;
          gapTop[i] = mid - half;
          gapBot[i] = mid + half;
          if (f <= 0.001) continue;
          const ww = cw + 0.75;
          // source column in S's coordinates (band space when the width prepass ran)
          const scx = needX ? cx0 - bx0 : cx0;
          // upper lip + philtrum: [my-ulH, my] -> [my-ulH, top]
          ctx.drawImage(S, scx, my - ulH - syOff, ww, ulH, cx0, my - ulH, ww, gapTop[i]! - (my - ulH));
          // lower lip + chin: [my, my+chinH] -> [bot, my+chinH+d]
          ctx.drawImage(S, scx, my - syOff, ww, chinH, cx0, gapBot[i]!, ww, my + chinH + d - gapBot[i]!);
          // under chin: [my+chinH, my+jawH] -> [my+chinH+d, my+jawH]
          ctx.drawImage(S, scx, my + chinH - syOff, ww, jawH - chinH, cx0, my + chinH + d, ww, jawH - chinH - d);
          if (gapBot[i]! - gapTop[i]! > 0.05) {
            if (first < 0) first = i;
            lastI = i;
          }
        }

        // 2) Mouth interior fills exactly the gap the warp opened. It is painted on a small layer (soft-edged
        //    lens, then teeth and tongue shading source-atop, so they keep the lens's soft edge) and composited.
        if (first >= 0 && lastI - first > 1) {
          const lc = sc.lctx;
          const lw = sc.layer.width;
          const lh = sc.layer.height;
          const lx0 = Math.round(x0);
          lc.setTransform(1, 0, 0, 1, 0, 0);
          lc.globalCompositeOperation = "source-over";
          lc.clearRect(0, 0, lw, lh);
          lc.translate(-lx0, -bandY0);
          lc.filter = sc.blurCss;
          lc.beginPath();
          lc.moveTo(x0 + (first + 0.5) * cw, (gapTop[first]! + gapBot[first]!) / 2);
          for (let i = first; i <= lastI; i++) if (gapBot[i]! - gapTop[i]! > 0.05) lc.lineTo(x0 + (i + 0.5) * cw, gapTop[i]!);
          lc.lineTo(x0 + (lastI + 0.5) * cw, (gapTop[lastI]! + gapBot[lastI]!) / 2);
          for (let i = lastI; i >= first; i--) if (gapBot[i]! - gapTop[i]! > 0.05) lc.lineTo(x0 + (i + 0.5) * cw, gapBot[i]!);
          lc.closePath();
          lc.fillStyle = "rgb(26,8,8)";
          lc.fill();
          lc.filter = "none";
          lc.globalCompositeOperation = "source-atop";
          const top = my - lift;
          lc.globalAlpha = 0.96;
          lc.drawImage(sc.texInterior, mx - hw, top, hw * 2, drop + lift);
          // Upper teeth: a faint band just under the upper lip, only when fairly open.
          const ta = clamp((lvl - 0.35) * 1.4) * 0.55;
          if (ta > 0) {
            lc.globalAlpha = ta;
            lc.drawImage(sc.texTeeth, mx - hw, top - 1, hw * 2, drop * 0.4);
          }
          // Tongue: a soft warm glow low in the mouth.
          lc.globalAlpha = 0.5 * clamp(lvl * 1.4);
          lc.drawImage(sc.texTongue, mx - hw * 0.6, my + drop * 0.95 - hw * 0.6, hw * 1.2, hw * 1.2);
          lc.globalAlpha = 1;
          lc.globalCompositeOperation = "source-over";
          lc.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(sc.layer, lx0, bandY0);
        }
      }

      // ---- Brows: translate the brow band up, stretch the skin between brow and eye, compress above ----
      if (eyes && brow > 0.01) {
        for (let b = 0; b < 2; b++) {
          const eye = b === 0 ? eyes.left : eyes.right;
          const ex = eye.cx * iw;
          const ey = eye.cy * ih;
          const ew = eye.w * iw;
          const eh = eye.h * ih;
          const R = brow * BROW_RAISE * eh;
          const yA = ey - eh * 4.2;
          const yB = ey - eh * 2.3;
          const yC = ey - eh * 1.55;
          const yD = ey - eh * 1.3;
          const hwB = ew * 0.85;
          const cwB = (2 * hwB) / BROW_COLS;
          for (let i = 0; i < BROW_COLS; i++) {
            const cx0 = ex - hwB + i * cwB;
            const u = Math.abs((cx0 + cwB / 2 - ex) / hwB);
            const r = R * (1 - smooth(0.25, 1, u));
            if (r < 0.05) continue;
            const ww = cwB + 0.6;
            ctx.drawImage(src, cx0, yA, ww, yB - yA, cx0, yA, ww, yB - yA - r); // forehead above: compressed
            ctx.drawImage(src, cx0, yB, ww, yC - yB, cx0, yB - r, ww, yC - yB); // the brow: moved up
            ctx.drawImage(src, cx0, yC, ww, yD - yC, cx0, yC - r, ww, yD - yC + r); // skin below: stretched
          }
        }
      }

      // ---- Gaze: shift the iris region inside a soft elliptical mask ----
      if (eyes && sc.eyeCv.length === 2 && (Math.abs(gazeX) > 0.01 || Math.abs(gazeY) > 0.01)) {
        for (let b = 0; b < 2; b++) {
          const eye = b === 0 ? eyes.left : eyes.right;
          const cv = sc.eyeCv[b]!;
          const gx = sc.eyeCtx[b]!;
          const ex = eye.cx * iw;
          const ey = eye.cy * ih;
          const dx = gazeX * GAZE_AMP_X * eye.w * iw;
          const dy = gazeY * GAZE_AMP_Y * eye.h * ih;
          const rx = ex - cv.width / 2;
          const ry = ey - cv.height / 2;
          gx.globalCompositeOperation = "copy";
          gx.drawImage(src, rx - dx, ry - dy, cv.width, cv.height, 0, 0, cv.width, cv.height);
          gx.globalCompositeOperation = "destination-in";
          gx.drawImage(sc.eyeMask[b]!, 0, 0);
          gx.globalCompositeOperation = "source-over";
          ctx.drawImage(cv, rx, ry);
        }
      }

      // ---- Blink: the upper lid comes down over the eye. The closed lid is skin painted in the colour sampled
      //      above the lash line (lighter than the lash shadow, darker toward the lash line), faded in above the
      //      open lid so there is no seam, with a curved lash line and a few lashes on its edge. The brow and
      //      the skin above the lid never move. The lid edge ends just below the lower lash line, so no sliver
      //      of eye white stays visible when closed. ----
      if (eyes && blink > 0.01) {
        const N = BLINK_COLS;
        const edge = sc.blinkY;
        for (let b = 0; b < 2; b++) {
          const eye = b === 0 ? eyes.left : eyes.right;
          const ex = eye.cx * iw;
          const ey = eye.cy * ih;
          const ew = eye.w * iw;
          const eh = eye.h * ih;
          const hw = ew * 0.54; // half width of the eye opening, corners included
          const rgb = sc.lidRgb[b] ?? "150,100,75";
          const [lr, lg, lb] = rgb.split(",").map(Number) as [number, number, number];
          const up = (u: number) => ey - eh * 0.5 * Math.pow(clamp(1 - u * u), 0.7); // upper lash line
          const low = (u: number) => ey + eh * 0.5 * Math.pow(clamp(1 - u * u), 0.8) + eh * 0.12; // just below the lower lash line
          for (let i = 0; i <= N; i++) {
            const u = (i / N) * 2 - 1;
            edge[i] = up(u) + (low(u) - up(u)) * blink;
          }
          const x = (i: number) => ex - hw + (i / N) * hw * 2;
          // 1. the real lid skin (its tone, grain and crease shadow) stretched down over the eye, column by column
          const cw = (hw * 2) / N;
          const y0 = ey - eh * 0.78; // common top: the brow and the skin above this line never move
          for (let i = 0; i < N; i++) {
            const u = ((i + 0.5) / N) * 2 - 1;
            const srcH = up(u) - y0;
            const dh = (edge[i]! + edge[i + 1]!) / 2 - y0;
            if (srcH < 1 || dh - srcH < 0.3) continue;
            ctx.drawImage(src, x(i), y0, cw + 0.6, srcH, x(i), y0, cw + 0.6, dh);
          }
          // 2. a soft veil in the closed-lid colour smooths the stretch; its edges feather out (shadowBlur)
          ctx.save();
          ctx.shadowColor = `rgba(${lr},${lg},${lb},${0.4 * blink})`;
          ctx.shadowBlur = Math.max(1, eh * 0.12 * s * scaleB);
          ctx.beginPath();
          ctx.moveTo(x(0), up(-1));
          for (let i = 0; i <= N; i++) ctx.lineTo(x(i), up((i / N) * 2 - 1));
          for (let i = N; i >= 0; i--) ctx.lineTo(x(i), edge[i]!);
          ctx.closePath();
          ctx.fillStyle = `rgba(${lr},${lg},${lb},${0.38 * blink})`;
          ctx.fill();
          ctx.restore();
          // lash line along the lid edge, thickest in the middle
          ctx.beginPath();
          ctx.moveTo(x(0), edge[0]!);
          for (let i = 1; i <= N; i++) ctx.lineTo(x(i), edge[i]!);
          ctx.strokeStyle = "rgb(34,20,16)";
          ctx.lineWidth = Math.max(1, eh * 0.11);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          ctx.globalAlpha = 0.85 * clamp(blink * 1.6);
          ctx.stroke();
          // short lashes along the edge, pointing down and a little outward
          ctx.lineWidth = Math.max(0.7, eh * 0.04);
          ctx.globalAlpha = 0.55 * blink;
          ctx.beginPath();
          const outward = b === 0 ? -1 : 1;
          for (let i = 2; i < N - 1; i += 2) {
            const bx = x(i);
            const by = edge[i]!;
            const len = eh * (0.22 + 0.1 * Math.sin(i * 1.9));
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + outward * len * 0.35 * (i / N), by + len);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // ---- Calibration guides (avatar lab only; allocation here does not matter) ----
      if (p.showGuides) {
        ctx.save();
        ctx.lineWidth = 2 / s;
        ctx.strokeStyle = "#00e5ff";
        ctx.strokeRect(mx - mw / 2, my - mh / 2, mw, mh);
        ctx.setLineDash([6 / s, 4 / s]);
        ctx.beginPath();
        ctx.moveTo(mx - mw * 1.15, my);
        ctx.lineTo(mx + mw * 1.15, my);
        ctx.stroke();
        ctx.strokeStyle = "#ffea00";
        ctx.strokeRect(mx - mw * 1.15, my + mh * 2.9 - 1 / s, mw * 2.3, 2 / s);
        ctx.strokeRect(mx - mw * 1.15, my, mw * 2.3, mh * 5);
        if (eyes) {
          ctx.setLineDash([]);
          ctx.strokeStyle = "#76ff03";
          guideEyes[0] = eyes.left;
          guideEyes[1] = eyes.right;
          for (const e of guideEyes) ctx.strokeRect((e.cx - e.w / 2) * iw, (e.cy - e.h / 2) * ih, e.w * iw, e.h * ih);
        }
        ctx.restore();
      }

      // ---- Frame cost -> 30 fps cap on slow devices; probe for tests ----
      const cost = performance.now() - t0;
      costEma += (cost - costEma) * 0.05;
      if (!capped && costEma > 11) capped = true;
      else if (capped && !slow && costEma < 6) capped = false;
      if (p.probe) {
        probe.t = t;
        probe.blink = blink;
        probe.gazeX = gazeX;
        probe.gazeY = gazeY;
        probe.dxPx = gazeX * GAZE_AMP_X * (eyes?.left.w ?? 0) * iw;
        probe.dyPx = gazeY * GAZE_AMP_Y * (eyes?.left.h ?? 0) * ih;
        probe.brow = brow;
        probe.nod = nod;
        probe.width = shape.width;
        probe.roundness = shape.roundness;
        probe.jaw = shape.jaw;
        probe.tilt = tiltS;
        probe.level = L;
        probe.drop = mouthDrop;
        probe.costMs = costEma;
        probe.capped = capped ? 1 : 0;
        probe.blinks = motion.blinkLog.length;
        probe.shifts = motion.gazeShifts;
        window.__avatarProbe = probe;
      }
    };

    let virtual = 0;
    if (propsRef.current.sim) {
      window.__avatarSim = {
        step: (ms: number) => {
          virtual += ms;
          frame(virtual);
        },
        now: () => virtual,
      };
      frame(0);
    } else raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      rmq?.removeEventListener?.("change", onRm);
      if (window.__avatarSim) delete window.__avatarSim;
    };
  }, []);

  const state = props.state ?? "idle";
  return (
    <div
      ref={wrapRef}
      className={`avatar-frame relative overflow-hidden ${props.className ?? ""}`}
      data-state={state}
      role="img"
      aria-label={props.alt ?? "Vigya"}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {state === "thinking" && (
        <div className="thinking-bubble absolute right-3 top-3" aria-hidden>
          <span />
          <span />
          <span />
        </div>
      )}
    </div>
  );
}
