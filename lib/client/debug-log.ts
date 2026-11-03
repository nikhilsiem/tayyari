// Field diagnostics for voice calls. Enabled by opening the app with ?debug=1 (remembered for the tab).
// Events are kept in memory, shown by the Live screen's debug overlay, and batched to /api/log so
// they appear in the server logs (no audio or transcripts are sent, only state names and numbers).
export interface DebugEvent { t: number; e: string; d?: string }

const buf: DebugEvent[] = [];
let pending: DebugEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const sid = Math.random().toString(36).slice(2, 8);

export function debugEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (new URLSearchParams(location.search).get("debug") === "1") sessionStorage.setItem("vigya-debug", "1");
    return sessionStorage.getItem("vigya-debug") === "1";
  } catch {
    return false;
  }
}

export function dlog(e: string, d?: string): void {
  if (!debugEnabled()) return;
  const ev = { t: Math.round(performance.now()), e, d };
  buf.push(ev);
  if (buf.length > 200) buf.shift();
  pending.push(ev);
  if (!timer) timer = setTimeout(flush, 1500);
}

function flush(): void {
  timer = null;
  const batch = pending;
  pending = [];
  if (!batch.length) return;
  void fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sid, ua: navigator.userAgent.slice(0, 120), events: batch }),
    keepalive: true,
  }).catch(() => {});
}

export function debugEvents(): DebugEvent[] {
  return buf.slice(-14);
}
