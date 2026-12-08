"use client";
// Teacher side of homework: set it for the batch, see how many students marked it done, close it.
// The AI also reminds each student once (lib/server/student-memory.ts memoryBlock).
import { useCallback, useEffect, useState } from "react";

interface Hw {
  id: string;
  text: string;
  done: number;
}

export default function HomeworkEditor({ id, editKey }: { id: string; editKey: string }) {
  const [list, setList] = useState<Hw[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const headers = { "x-edit-key": editKey, "Content-Type": "application/json" };

  const load = useCallback(() => {
    fetch(`/api/teachers/${id}/homework`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ homework: Hw[] }>) : null))
      .then((x) => {
        if (!x) throw new Error("load");
        setList(x.homework);
        setErr("");
      })
      .catch(() => setErr("Could not load the homework. Check your connection and reload the page."));
  }, [id, editKey]);
  useEffect(load, [load]);

  const add = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const r = await fetch(`/api/teachers/${id}/homework`, { method: "POST", headers, body: JSON.stringify({ text }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setText("");
      setErr("");
      load();
    } else setErr("Could not set the homework. Try again.");
  };
  const close = async (hid: string) => {
    setList((l) => l?.filter((h) => h.id !== hid) ?? null);
    const r = await fetch(`/api/teachers/${id}/homework?hid=${encodeURIComponent(hid)}`, { method: "DELETE", headers }).catch(() => null);
    if (!r?.ok) {
      setErr("Could not close the homework. Try again.");
      load();
    }
  };

  return (
    <section className="card space-y-3 p-4" aria-label="Homework">
      <div>
        <h2 className="font-extrabold">Homework</h2>
        <p className="text-sm text-muted">Students see it on their home screen, and your AI asks them about it once.</p>
      </div>
      {err && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">
          {err}
        </p>
      )}
      {list?.length === 0 && <p className="text-sm text-muted">No homework set.</p>}
      {list?.map((h) => (
        <div key={h.id} className="flex items-start gap-3 rounded-[var(--radius-sm)] bg-surface-2 p-3">
          <p className="min-w-0 flex-1 text-sm font-semibold">{h.text}</p>
          <span className="shrink-0 text-xs text-muted tabular-nums">{h.done} done</span>
          <button type="button" onClick={() => close(h.id)} className="-my-3 inline-flex min-h-11 shrink-0 items-center px-2 text-xs font-bold text-redpen underline">
            Close
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void add()}
          maxLength={300}
          placeholder="e.g. HC Verma ch. 4, Q 1-10"
          className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-border-strong/50 bg-surface px-3 text-sm"
        />
        <button type="button" onClick={() => void add()} disabled={busy || !text.trim()} className="press min-h-11 shrink-0 rounded-[var(--radius-sm)] bg-accent px-4 text-sm font-bold text-white disabled:opacity-50">
          Set
        </button>
      </div>
    </section>
  );
}
