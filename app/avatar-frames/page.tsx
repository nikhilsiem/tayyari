"use client";
// TEMPORARY verification harness (deleted after the Playwright run). ?v=before|after
import { useEffect, useRef, useState } from "react";
import Avatar, { type AvatarFreeze, type AvatarState } from "@/components/Avatar";
import AvatarBefore from "@/components/_AvatarBefore";
import { VIGYA } from "@/lib/persona";

export default function Page() {
  const [v, setV] = useState("after");
  const [state, setState] = useState<AvatarState>("idle");
  const [freeze, setFreeze] = useState<AvatarFreeze | undefined>();
  const [blinkSignal, setBlinkSignal] = useState(0);
  const level = useRef(0);
  const user = useRef(0);
  const shape = useRef(0.45);
  const caption = useRef("");
  const [useShapeRef, setUseShapeRef] = useState(true);
  useEffect(() => {
    setV(new URLSearchParams(location.search).get("v") ?? "after");
    (window as unknown as Record<string, unknown>).__h = {
      level: (x: number) => (level.current = x),
      user: (x: number) => (user.current = x),
      shape: (x: number) => (shape.current = x),
      caption: (x: string) => (caption.current = x),
      state: setState,
      freeze: setFreeze,
      blink: () => setBlinkSignal((n) => n + 1),
      useShapeRef: setUseShapeRef,
    };
  }, []);
  const cls = "h-[750px] w-[600px]";
  return (
    <div style={{ background: "#111", width: 600, height: 750 }} data-ready={v}>
      {v === "before" ? (
        <AvatarBefore portrait={VIGYA.portrait} mouth={VIGYA.mouth} eyes={VIGYA.eyes} levelRef={level} state={state} zoom={1.12} blinkSignal={blinkSignal} className={cls} />
      ) : (
        <Avatar
          portrait={VIGYA.portrait}
          mouth={VIGYA.mouth}
          eyes={VIGYA.eyes}
          levelRef={level}
          userLevelRef={user}
          shapeRef={useShapeRef ? shape : undefined}
          captionRef={caption}
          state={state}
          zoom={1.12}
          className={cls}
          sim={{ seed: 42 }}
          probe
          freeze={freeze}
          blinkSignal={blinkSignal}
        />
      )}
    </div>
  );
}
