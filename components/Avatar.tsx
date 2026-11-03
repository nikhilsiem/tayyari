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
      const drop = lvl * mh * 0.85 * jitter;
      const lift = drop * 0.12;
      if (drop > 0.15) {
        // 1) Warp: thin columns (about 2 source px) so the displacement is smooth with no visible
        //    steps. Upper lip is lifted a little, lips + chin move down with the jaw, and the
        //    neck strip below is compressed back to its original edge so nothing tears.
        const hw = mw * 0.5 * (0.92 - 0.1 * lvl);
        const jw = mw * 2.3;
        const x0 = mx - jw / 2;
        const N = Math.max(40, Math.min(220, Math.round(jw / 2)));
        const cw = jw / N;
        const ulH = mh * 1.3;
        const chinH = mh * 2.9;
        const jawH = mh * 5.0;
        // Per column: the interior opening [top, bot] (zero height outside the lips, tapering to
        // the corners). Everything else is stretched or compressed to meet it, so there are no gaps.
        const gx = (i: number) => x0 + (i + 0.5) * cw;
        const gapTop: number[] = new Array(N);
        const gapBot: number[] = new Array(N);
        for (let i = 0; i < N; i++) {
          const cx0 = x0 + i * cw;
          const u = Math.abs((cx0 + cw / 2 - mx) / (jw / 2));
          const f = 1 - smooth(0.36, 1, u);
          const d = drop * f;
          const l = lift * f;
          const um = Math.abs(gx(i) - mx) / hw;
          const k = um >= 1 ? 0 : 1 - Math.pow(um, 2.4);
          const mid = my + (d - l) / 2;
          const half = ((d + l) / 2) * k;
          gapTop[i] = mid - half;
          gapBot[i] = mid + half;
          if (f <= 0.001) continue;
          const ww = cw + 0.75;
          // upper lip + philtrum: [my-ulH, my] -> [my-ulH, top]
          ctx.drawImage(src, cx0, my - ulH, ww, ulH, cx0, my - ulH, ww, gapTop[i] - (my - ulH));
          // lower lip + chin: [my, my+chinH] -> [bot, my+chinH+d]
          ctx.drawImage(src, cx0, my, ww, chinH, cx0, gapBot[i], ww, my + chinH + d - gapBot[i]);
          // under chin: [my+chinH, my+jawH] -> [my+chinH+d, my+jawH]
          ctx.drawImage(src, cx0, my + chinH, ww, jawH - chinH, cx0, my + chinH + d, ww, jawH - chinH - d);
        }

        // 2) Mouth interior fills exactly the gap the warp opened, narrowed towards the corners
        //    with a soft edge, so it never spills over the lips.
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i < N; i++) {
          if (gapBot[i] - gapTop[i] > 0.05) pts.push([gx(i), gapTop[i], gapBot[i]]);
        }
        if (pts.length > 2) {
          ctx.save();
          const soft = Math.max(0.6, mh * 0.05);
          try {
            ctx.filter = `blur(${soft * s}px)`;
          } catch {
            /* older Safari: no canvas filter, hard edge is acceptable */
          }
          ctx.beginPath();
          ctx.moveTo(pts[0][0], (pts[0][1] + pts[0][2]) / 2);
          for (const [x, top] of pts) ctx.lineTo(x, top);
          ctx.lineTo(pts[pts.length - 1][0], (pts[pts.length - 1][1] + pts[pts.length - 1][2]) / 2);
          for (let j = pts.length - 1; j >= 0; j--) ctx.lineTo(pts[j][0], pts[j][2]);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, my - lift, 0, my + drop);
          g.addColorStop(0, "rgba(40,14,12,0.96)");
          g.addColorStop(0.5, "rgba(26,8,8,0.97)");
          g.addColorStop(1, "rgba(70,26,24,0.95)");
          ctx.fillStyle = g;
          ctx.fill();
          ctx.filter = "none";
          ctx.clip();
          // Upper teeth: a faint band just under the upper lip, only when fairly open.
          const ta = clamp((lvl - 0.35) * 1.4) * 0.55;
          if (ta > 0) {
            const tg = ctx.createLinearGradient(0, my - lift, 0, my - lift + drop * 0.35);
            tg.addColorStop(0, `rgba(236,228,218,${ta})`);
            tg.addColorStop(1, "rgba(236,228,218,0)");
            ctx.fillStyle = tg;
            ctx.fillRect(mx - hw, my - lift - 1, hw * 2, drop * 0.4);
          }
          // Tongue: a soft warm glow low in the mouth.
          const tr = ctx.createRadialGradient(mx, my + drop * 0.95, 0, mx, my + drop * 0.95, hw * 0.6);
          tr.addColorStop(0, `rgba(140,58,54,${0.5 * clamp(lvl * 1.4)})`);
          tr.addColorStop(1, "rgba(140,58,54,0)");
          ctx.fillStyle = tr;
          ctx.fillRect(mx - hw, my - lift, hw * 2, drop * 1.4);
          ctx.restore();
        }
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
