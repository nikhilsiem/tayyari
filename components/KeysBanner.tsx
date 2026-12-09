"use client";
// Shown when the server has no AI keys (e.g. `docker compose up` with no .env). The app still works:
// chat falls back to the in-browser model and speech to the browser's own engines. The banner says so
// plainly and offers the scripted demo (?demo=1), which needs nothing at all.
import Link from "next/link";
import { useEffect, useState } from "react";
import { getConfig } from "@/lib/client/config";
import type { ProviderConfig } from "@/lib/types";

export default function KeysBanner() {
  const [cfg, setCfg] = useState<ProviderConfig | null>(null);
  useEffect(() => {
    let live = true;
    getConfig().then((c) => live && setCfg(c));
    return () => {
      live = false;
    };
  }, []);
  // A setup note for whoever runs the app: students on a deployment never see it, even one that runs on the browser voice by choice.
  // NEXT_PUBLIC_DEMO: the local demo (npm run demo) runs without speech keys on purpose.
  if (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_DEMO === "1" || !cfg || (cfg.serverLLM && cfg.serverSTT)) return null;
  const missing = [!cfg.serverLLM && "AI chat", !cfg.serverSTT && "Indian-language speech"].filter(Boolean).join(" and ");
  return (
    <div role="status" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-[0.8125rem] leading-snug text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-bold">API key not set: {missing}</p>
      <p className="mt-1">
        {!cfg.serverLLM ? "Chat runs on the free in-browser model (WebGPU). " : ""}
        {!cfg.serverSTT ? "Speech uses your browser’s own recogniser. " : ""}
        Add keys to <code className="font-mono">.env</code> (see <code className="font-mono">.env.example</code>) for the full Gnani + Groq voice.
      </p>
      <p className="mt-2 flex flex-wrap gap-3 font-semibold">
        <Link href="/live?demo=1" className="underline underline-offset-2">Try the demo call →</Link>
        <Link href="/chat?demo=1" className="underline underline-offset-2">Demo text chat →</Link>
      </p>
    </div>
  );
}
