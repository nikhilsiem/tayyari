"use client";
// Who can use the teacher's AI: anyone with the link, or only their batch (a join code students enter once).
import { useState } from "react";

export default function TwinAccess({ id, editKey, name, initialCode, link }: { id: string; editKey: string; name: string; initialCode: string | null; link: string }) {
  const [code, setCode] = useState<string | null>(initialCode);
  const [busy, setBusy] = useState(false);
  const set = async (batchOnly: boolean) => {
    if (batchOnly && code && !confirm("Make a new code? Students who joined with the old code must enter the new one.")) return;
    if (!batchOnly && !confirm(`Open ${name}'s AI to anyone with the link?`)) return;
    setBusy(true);
    const r = await fetch(`/api/teachers/${id}/access`, { method: "POST", headers: { "x-edit-key": editKey, "Content-Type": "application/json" }, body: JSON.stringify({ batchOnly }) }).catch(() => null);
    if (r?.ok) setCode(((await r.json()) as { joinCode: string | null }).joinCode);
    else alert("Could not change this right now. Try again.");
    setBusy(false);
  };
  const share = code ? `Study with my AI teacher ${name} on Brightor. Open ${link} and enter our batch code: ${code}` : "";
  return (
    <section className="card space-y-3 p-4" aria-labelledby="twin-access">
      <h2 id="twin-access" className="font-extrabold">
        Who can use {name}
      </h2>
      <div role="radiogroup" aria-label={`Who can use ${name}`} className="grid gap-2 sm:grid-cols-2">
        <button type="button" role="radio" aria-checked={!code} disabled={busy} onClick={() => code && void set(false)} className={`press min-h-14 rounded-[var(--radius-sm)] border-2 px-3 py-2 text-left ${!code ? "border-accent bg-surface-2" : "border-border"}`}>
          <span className="block text-sm font-extrabold">Anyone with the link</span>
          <span className="block text-xs text-muted">Good for sharing widely.</span>
        </button>
        <button type="button" role="radio" aria-checked={!!code} disabled={busy} onClick={() => !code && void set(true)} className={`press min-h-14 rounded-[var(--radius-sm)] border-2 px-3 py-2 text-left ${code ? "border-accent bg-surface-2" : "border-border"}`}>
          <span className="block text-sm font-extrabold">Only my batch</span>
          <span className="block text-xs text-muted">Students enter a code once. Hidden from the public list.</span>
        </button>
      </div>
      {code && (
        <div className="rounded-[var(--radius-sm)] bg-surface-2 p-3">
          <p className="text-xs font-bold text-muted">Batch code</p>
          <p className="font-mono text-2xl font-extrabold tracking-[0.3em]">{code}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-10 items-center rounded-full bg-[#25d366] px-4 text-xs font-extrabold text-[#06301a]">
              Send link and code on WhatsApp
            </a>
            <button type="button" disabled={busy} onClick={() => void set(true)} className="press min-h-10 rounded-full border border-border px-4 text-xs font-bold">
              New code
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
