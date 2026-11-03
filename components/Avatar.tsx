"use client";
// Photo-style talking avatar. Draws the persona portrait on a <canvas> and animates it:
//  - jaw: the strip below the mouth line is redrawn in vertical columns, each pushed down by a
//    bell-shaped amount (full under the mouth, zero at the cheeks), so there are no side seams;
//    the chin moves with the jaw and the neck below it is compressed back to its original edge.
//  - mouth interior: a dark lens with a soft gradient, upper-teeth hint and tongue hint.
//  - upper lip: compressed upwards a little.
//  - blinks: the eyelid strip above each eye is stretched down over the eye (if eyes are set).
//  - idle life: breathing scale + head bob, nods while speaking, tilt while thinking.
// Works with any image the browser can decode (svg, jpg, png, webp).
import { useEffect, useRef, type RefObject } from "react";
import type { Box } from "@/lib/persona";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

export interface AvatarProps {
  portrait: string;
  mouth: Box;
  eyes?: { left: Box; right: Box };
  /** Mouth openness 0..1 (prop). Ignored when levelRef is given. */
  level?: number;
  /** Mouth openness 0..1 updated at audio rate without React re-renders. */
  levelRef?: RefObject<number>;
  state?: AvatarState;
  /** Draw calibration boxes (avatar lab). */
  showGuides?: boolean;
  /** Extra zoom on the face beyond cover-fit (default 1.15). */
  zoom?: number;
  /** Force a blink now (avatar lab): increment to trigger. */
  blinkSignal?: number;
  className?: string;
  alt?: string;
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

export default function Avatar(props: AvatarProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const srcRef = useRef<HTMLCanvasElement | null>(null);
  const blinkRef = useRef({ next: 2, start: -1, double: false });

  // Load / reload the portrait.
  useEffect(() => {
    let alive = true;
    srcRef.current = null;
    loadSource(props.portrait)
      .then((c) => alive && (srcRef.current = c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [props.portrait]);

  useEffect(() => {
    blinkRef.current.start = -2; // request a blink on next frame
  }, [props.blinkSignal]);

  // Size the backing store to CSS size × devicePixelRatio.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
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
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0;
    let last = performance.now();
    let L = 0; // smoothed level
    let tilt = 0;
    let nodAmp = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const p = propsRef.current;
      const src = srcRef.current;
      const W = canvas.width;
      const H = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!src) return;

      // Level smoothing with attack/release.
      const raw = clamp(p.levelRef ? p.levelRef.current ?? 0 : p.level ?? 0);
      const tau = raw > L ? 0.03 : 0.085;
      L += (raw - L) * (1 - Math.exp(-dt / tau));
      if (L < 0.002) L = 0;
      const speaking = p.state === "speaking" || L > 0.02;

      // Head motion.
      const thinking = p.state === "thinking";
      tilt += ((thinking ? -0.022 : 0) - tilt) * (1 - Math.exp(-dt / 0.35));
      nodAmp += ((speaking ? 1 : 0) - nodAmp) * (1 - Math.exp(-dt / 0.4));
      const breath = reduce ? 0 : Math.sin((t * 2 * Math.PI) / 4.2);
      const bob = reduce ? 0 : breath * 0.0035 * H + nodAmp * Math.sin(t * 4.1) * 0.003 * H;
      const scaleB = 1 + (reduce ? 0 : breath * 0.004);

      const iw = src.width;
      const ih = src.height;
      const m = p.mouth;
      const eyes = p.eyes;
      const fx = m.cx;
      const fy = eyes ? (eyes.left.cy + m.cy) / 2 : m.cy - 0.08;
      const s = Math.max(W / iw, H / ih) * Math.max(1.02, p.zoom ?? 1.15);
      let ox = W / 2 - fx * iw * s;
      let oy = H * 0.5 - fy * ih * s;
      ox = clamp(ox, W - iw * s, 0);
      oy = clamp(oy, H - ih * s, 0);

      ctx.translate(W / 2, H * 0.95);
      ctx.rotate(reduce ? 0 : tilt);
      ctx.scale(scaleB, scaleB);
      ctx.translate(-W / 2, -H * 0.95 + bob);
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
      const lvl = clamp(L * 1.1);
      const jitter = speaking && !reduce ? 1 + 0.06 * Math.sin(t * 23) : 1;
      const drop = lvl * mh * 1.15 * jitter;
      const lift = drop * 0.16;
      if (drop > 0.15) {
        const hw = mw * 0.5 * (0.9 - 0.12 * lvl);
        // Interior lens.
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx - hw, my);
        ctx.bezierCurveTo(mx - hw * 0.5, my - lift * 1.4, mx + hw * 0.5, my - lift * 1.4, mx + hw, my);
        ctx.bezierCurveTo(mx + hw * 0.55, my + drop * 1.38, mx - hw * 0.55, my + drop * 1.38, mx - hw, my);
        ctx.closePath();
        const g = ctx.createRadialGradient(mx, my + drop * 0.45, 0, mx, my + drop * 0.45, hw);
        g.addColorStop(0, "#1c0606");
        g.addColorStop(0.55, "#330d0c");
        g.addColorStop(1, "#5a2320");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.clip();
        // Upper teeth hint.
        const ta = clamp((lvl - 0.2) * 1.6) * 0.75;
        if (ta > 0) {
          const tg = ctx.createLinearGradient(0, my - lift, 0, my - lift + drop * 0.32);
          tg.addColorStop(0, `rgba(242,236,228,${ta})`);
          tg.addColorStop(1, `rgba(200,190,180,${ta * 0.2})`);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.ellipse(mx, my - lift, hw * 0.62, drop * 0.3, 0, 0, Math.PI);
          ctx.fill();
        }
        // Tongue hint.
        ctx.fillStyle = `rgba(150,60,56,${0.55 * clamp(lvl * 1.5)})`;
        ctx.beginPath();
        ctx.ellipse(mx, my + drop * 1.05, hw * 0.55, drop * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Columns: upper lip compressed upward; jaw pushed down.
        const jw = mw * 2.3;
        const x0 = mx - jw / 2;
        const N = 30;
        const cw = jw / N;
        const ulH = mh * 1.3;
        const chinH = mh * 2.9;
        const jawH = mh * 5.0;
        for (let i = 0; i < N; i++) {
          const cx0 = x0 + i * cw;
          const u = Math.abs((cx0 + cw / 2 - mx) / (jw / 2));
          const f = 1 - smooth(0.36, 1, u);
          if (f <= 0.001) continue;
          const d = drop * f;
          const l = lift * f;
          const ww = cw + 0.6;
          // upper lip: [my-ulH, my] -> [my-ulH, my-l]
          ctx.drawImage(src, cx0, my - ulH, ww, ulH, cx0, my - ulH, ww, ulH - l);
          // jaw (lips + chin): [my, my+chinH] -> [my+d, my+chinH+d]
          ctx.drawImage(src, cx0, my, ww, chinH, cx0, my + d, ww, chinH);
          // under chin: [my+chinH, my+jawH] -> [my+chinH+d, my+jawH]
          ctx.drawImage(src, cx0, my + chinH, ww, jawH - chinH, cx0, my + chinH + d, ww, jawH - chinH - d);
        }
        // Soft shadow along the inner lower lip.
        ctx.save();
        ctx.globalAlpha = 0.25 * clamp(lvl * 2);
        ctx.strokeStyle = "#2a0a08";
        ctx.lineWidth = Math.max(1, mh * 0.08);
        ctx.beginPath();
        ctx.moveTo(mx - hw * 0.8, my + drop * 0.35);
        ctx.quadraticCurveTo(mx, my + drop * 1.05, mx + hw * 0.8, my + drop * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // ---- Blinks ----
      if (eyes) {
        const b = blinkRef.current;
        if (b.start === -2) b.start = t;
        if (b.start < 0 && t >= b.next) {
          b.start = t;
          b.double = Math.random() < 0.15;
        }
        let amt = 0;
        if (b.start >= 0) {
          const e = t - b.start;
          const one = (x: number) => (x < 0.07 ? x / 0.07 : x < 0.1 ? 1 : x < 0.22 ? 1 - (x - 0.1) / 0.12 : 0);
          amt = Math.max(one(e), b.double ? one(e - 0.28) : 0);
          if (e > (b.double ? 0.52 : 0.24)) {
            b.start = -1;
            b.next = t + (thinking ? 1.8 : 2.4) + Math.random() * 3.6;
          }
        }
        if (amt > 0.01) {
          for (const eye of [eyes.left, eyes.right]) {
            const ex = eye.cx * iw;
            const ey = eye.cy * ih;
            const ew = eye.w * iw;
            const eh = eye.h * ih;
            const lw = ew * 1.25;
            const lx0 = ex - lw / 2;
            const top = ey - eh * 1.35;
            const sh = eh * 0.85; // lid strip height (ends just above the opening)
            const N = 16;
            const cw = lw / N;
            ctx.save();
            ctx.strokeStyle = "rgba(25,12,8,0.75)";
            ctx.lineWidth = Math.max(1, eh * 0.12);
            ctx.beginPath();
            let first = true;
            for (let i = 0; i < N; i++) {
              const cx0 = lx0 + i * cw;
              const u = (cx0 + cw / 2 - ex) / (lw / 2);
              const f = Math.sqrt(clamp(1 - u * u));
              const cover = amt * f * eh * 1.15;
              if (cover <= 0.05) continue;
              ctx.drawImage(src, cx0, top, cw + 0.6, sh, cx0, top, cw + 0.6, sh + cover);
              const yEdge = top + sh + cover;
              if (first) ctx.moveTo(cx0, yEdge);
              first = false;
              ctx.lineTo(cx0 + cw, yEdge);
            }
            ctx.globalAlpha = amt;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // ---- Calibration guides ----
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
          for (const e of [eyes.left, eyes.right]) {
            ctx.strokeRect((e.cx - e.w / 2) * iw, (e.cy - e.h / 2) * ih, e.w * iw, e.h * ih);
          }
        }
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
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
