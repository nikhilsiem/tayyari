"use client";
// Calibration bench for the talking avatar. Drop in a photo, line the boxes up with the lips and
// eyes, test the mouth with the level slider, then paste the JSON into lib/persona.ts.
import { useEffect, useRef, useState } from "react";
import Avatar, { type AvatarState } from "@/components/Avatar";
import { VIGYA, type Box } from "@/lib/persona";

type Eyes = { left: Box; right: Box };
const DEFAULT_EYES: Eyes = {
  left: { cx: 0.42, cy: 0.4, w: 0.07, h: 0.025 },
  right: { cx: 0.58, cy: 0.4, w: 0.07, h: 0.025 },
};

function Slider({ label, value, onChange, min = 0, max = 1, step = 0.001 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-2 text-sm">
      <span className="font-semibold">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent-2)]" />
      <span className="text-right tabular-nums text-muted">{value.toFixed(3)}</span>
    </label>
  );
}

function BoxEditor({ title, box, onChange }: { title: string; box: Box; onChange: (b: Box) => void }) {
  const set = (k: keyof Box) => (v: number) => onChange({ ...box, [k]: v });
  return (
    <fieldset className="card space-y-1.5 p-3">
      <legend className="px-1 text-sm font-bold">{title}</legend>
      <Slider label="centre x" value={box.cx} onChange={set("cx")} />
      <Slider label="centre y" value={box.cy} onChange={set("cy")} />
      <Slider label="width" value={box.w} onChange={set("w")} max={0.4} />
      <Slider label="height" value={box.h} onChange={set("h")} max={0.15} />
    </fieldset>
  );
}

export default function AvatarLab() {
  const [portrait, setPortrait] = useState(VIGYA.portrait);
  const [mouth, setMouth] = useState<Box>(VIGYA.mouth);
  const [eyes, setEyes] = useState<Eyes>(VIGYA.eyes ?? DEFAULT_EYES);
  const [useEyes, setUseEyes] = useState(!!VIGYA.eyes);
  const [mirror, setMirror] = useState(true);
  const [level, setLevel] = useState(0);
  const [talk, setTalk] = useState(false);
  const [state, setState] = useState<AvatarState>("idle");
  const [guides, setGuides] = useState(true);
  const [blink, setBlink] = useState(0);
  const levelRef = useRef(0);

  // Synthetic speech-like envelope for "auto talk".
  useEffect(() => {
    if (!talk) {
      levelRef.current = level;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      const s = now / 1000;
      const syll = Math.max(0, Math.sin(s * 11)) * (0.55 + 0.45 * Math.sin(s * 2.7));
      levelRef.current = Math.min(1, Math.max(0, syll * (Math.sin(s * 0.9) > -0.6 ? 1 : 0)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [talk, level]);

  const setLeft = (b: Box) => setEyes((e) => ({ left: b, right: mirror ? { ...b, cx: 1 - b.cx } : e.right }));
  const setRight = (b: Box) => setEyes((e) => ({ right: b, left: mirror ? { ...b, cx: 1 - b.cx } : e.left }));
  const json = JSON.stringify({ portrait, mouth: round(mouth), ...(useEyes ? { eyes: { left: round(eyes.left), right: round(eyes.right) } } : {}) }, null, 2);

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <h1 className="text-2xl font-extrabold">Avatar lab</h1>
      <p className="text-sm text-muted">
        Calibrate the talking portrait. Cyan box = closed lips (centre line = where the lips meet); yellow = jaw strip (line = chin); green = eyes (the open eye, lid to lower lash).
      </p>
      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="space-y-3">
          <Avatar
            portrait={portrait}
            mouth={mouth}
            eyes={useEyes ? eyes : undefined}
            levelRef={levelRef}
            state={state}
            showGuides={guides}
            blinkSignal={blink}
            className="aspect-[4/5] w-full"
          />
          <div className="card space-y-2 p-3">
            <Slider label="level" value={level} onChange={(v) => (setTalk(false), setLevel(v))} />
            <div className="flex flex-wrap gap-2 text-sm">
              <button type="button" onClick={() => setTalk((v) => !v)} className="min-h-11 rounded-full border border-border bg-card px-4 font-semibold" aria-pressed={talk}>
                {talk ? "Stop auto-talk" : "Auto-talk"}
              </button>
              <button type="button" onClick={() => setBlink((b) => b + 1)} className="min-h-11 rounded-full border border-border bg-card px-4 font-semibold">
                Blink
              </button>
              <select value={state} onChange={(e) => setState(e.target.value as AvatarState)} className="min-h-11 rounded-full border border-border bg-card px-3" aria-label="state">
                {["idle", "listening", "thinking", "speaking"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} className="h-5 w-5" /> guides
              </label>
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <div className="card space-y-2 p-3 text-sm">
            <label className="block font-semibold">
              Portrait URL (svg/jpg/png/webp under /public)
              <input value={portrait} onChange={(e) => setPortrait(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-bg px-3" />
            </label>
            <label className="block font-semibold">
              …or try a local photo (stays in this browser)
              <input type="file" accept="image/*" className="mt-1 block w-full" onChange={(e) => e.target.files?.[0] && setPortrait(URL.createObjectURL(e.target.files[0]))} />
            </label>
          </div>
          <BoxEditor title="Mouth (closed lips)" box={mouth} onChange={setMouth} />
          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={useEyes} onChange={(e) => setUseEyes(e.target.checked)} className="h-5 w-5" /> Blink (eyes configured)
          </label>
          {useEyes && (
            <>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="h-5 w-5" /> Mirror left/right (frontal photo)
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <BoxEditor title="Left eye (viewer's left)" box={eyes.left} onChange={setLeft} />
                <BoxEditor title="Right eye" box={eyes.right} onChange={setRight} />
              </div>
            </>
          )}
          <div className="card p-3">
            <div className="mb-1 flex items-center justify-between text-sm font-bold">
              Paste into VIGYA in lib/persona.ts
              <button type="button" onClick={() => navigator.clipboard?.writeText(json)} className="min-h-10 rounded-full border border-border px-3 text-sm">
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-surface-2 p-3 text-xs">{json}</pre>
          </div>
        </div>
      </div>
    </main>
  );
}

function round(b: Box): Box {
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return { cx: r(b.cx), cy: r(b.cy), w: r(b.w), h: r(b.h) };
}
