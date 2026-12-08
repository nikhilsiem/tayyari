"use client";
// "Put <teacher> on your website": the one-line embed snippet (public/embed.js).
import { useState } from "react";

export default function TwinEmbed({ id, name, origin, batchOnly }: { id: string; name: string; origin: string; batchOnly: boolean }) {
  const [copied, setCopied] = useState(false);
  const snippet = `<script src="${origin}/embed.js" data-teacher="${id}" data-label="Ask ${name.replace(/"/g, "")}" async></script>`;
  return (
    <details className="card p-4">
      <summary className="flex min-h-11 cursor-pointer items-center font-extrabold">Put {name} on your website</summary>
      <p className="mt-2 text-sm text-muted">Paste this line into your coaching website or page builder (before &lt;/body&gt;). A button opens {name}&apos;s AI: students talk or type, as in the app.</p>
      {batchOnly && <p className="mt-1 text-xs font-semibold text-redpen">Your AI is batch-only: on some browsers students must open the link in a new tab to enter the code.</p>}
      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-[var(--radius-sm)] bg-surface-2 p-3 font-mono text-xs">{snippet}</pre>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard?.writeText(snippet).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="press mt-2 min-h-10 rounded-full border border-border px-4 text-xs font-bold"
      >
        {copied ? "Copied" : "Copy the code"}
      </button>
    </details>
  );
}
