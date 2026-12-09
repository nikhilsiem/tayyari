"use client";
// Top of the tutor's page: how many students are waiting for them right now (held answers and questions handed over),
// with one tap down to the inbox. Hidden when nobody is waiting. Polls every 30 s while the page is open.
import { useEffect, useState } from "react";

export default function WaitingBanner({ id, editKey }: { id: string; editKey: string }) {
  const [n, setN] = useState({ held: 0, asks: 0 });
  useEffect(() => {
    let live = true;
    const load = () =>
      fetch(`/api/teachers/${id}/inbox?counts=1`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ held?: number; asks?: number }>) : null))
        .then((j) => live && j && setN({ held: Number(j.held) || 0, asks: Number(j.asks) || 0 }))
        .catch(() => {});
    void load();
    const t = setInterval(() => document.hidden || void load(), 30_000);
    const again = (e: Event) => {
      const d = (e as CustomEvent<{ held: number; asks: number } | null>).detail;
      if (d) setN(d);
      else void load();
    };
    window.addEventListener("brightor:inbox-changed", again);
    return () => {
      live = false;
      clearInterval(t);
      window.removeEventListener("brightor:inbox-changed", again);
    };
  }, [id, editKey]);
  const total = n.held + n.asks;
  if (!total) return null;
  const parts = [n.held ? `${n.held} answer${n.held === 1 ? "" : "s"} to check` : "", n.asks ? `${n.asks} question${n.asks === 1 ? "" : "s"} for you` : ""].filter(Boolean);
  return (
    <a
      href="#twin-inbox"
      onClick={(e) => {
        e.preventDefault();
        (document.getElementById(n.held ? "twin-held" : "twin-inbox") ?? document.getElementById("twin-inbox"))?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
      className="press flex min-h-14 items-center gap-3 rounded-[var(--radius)] border-2 border-redpen/50 bg-card px-4 py-3 shadow-[var(--shadow)]"
    >
      <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-redpen px-2 text-lg font-extrabold tabular-nums text-white">{total}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">{total === 1 ? "A student is waiting for you" : `${total} students are waiting for you`}</span>
        <span className="block text-sm text-muted">{parts.join(" · ")}</span>
      </span>
      <span className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-accent-strong px-4 text-sm font-bold text-on-accent">Check now</span>
    </a>
  );
}
