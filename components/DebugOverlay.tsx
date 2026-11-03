"use client";
// Small on-screen log of voice-call events, shown only when the app was opened with ?debug=1.
import { useEffect, useState } from "react";
import { debugEnabled, debugEvents, type DebugEvent } from "@/lib/client/debug-log";

export default function DebugOverlay() {
  const [on, setOn] = useState(false);
  const [ev, setEv] = useState<DebugEvent[]>([]);
  useEffect(() => {
    if (!debugEnabled()) return;
    setOn(true);
    const id = setInterval(() => setEv(debugEvents()), 500);
    return () => clearInterval(id);
  }, []);
  if (!on) return null;
  return (
    <pre className="pointer-events-none fixed left-2 top-14 z-50 max-w-[90vw] rounded bg-black/70 p-2 text-[10px] leading-tight text-lime-300">
      {ev.map((x, i) => `${x.t} ${x.e}${x.d ? " " + x.d : ""}`).join("\n") || "debug on"}
    </pre>
  );
}
