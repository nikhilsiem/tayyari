"use client";
// Bottom sheet (centred dialog on wide screens) rendered inside the app frame. Escape and the
// backdrop close it; focus moves in on open and back to the opener on close.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";

export default function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
  footer,
  size = "auto",
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "auto" | "tall";
}) {
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const p = panel.current;
    const first = p?.querySelector<HTMLElement>("[data-autofocus]") ?? p?.querySelector<HTMLElement>("input, textarea, button");
    setTimeout(() => first?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && p) {
        const f = [...p.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, textarea, select")];
        if (!f.length) return;
        const [a, z] = [f[0], f[f.length - 1]];
        if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus());
        else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus());
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="sheet-backdrop absolute inset-0 bg-black/45" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? id : undefined}
        className={`sheet relative flex w-full flex-col overflow-hidden rounded-t-[28px] bg-card text-fg shadow-[var(--shadow-lg)] sm:rounded-[28px] ${
          size === "tall" ? "max-h-[92%] h-[92%] sm:h-auto" : "max-h-[92%]"
        }`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-border sm:hidden" aria-hidden />
        {title && (
          <div className="flex shrink-0 items-center gap-2 px-5 pb-1 pt-2">
            <h2 id={id} className="min-w-0 flex-1 text-lg font-extrabold tracking-tight">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label={closeLabel} className="press -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2">
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="scroll-area min-h-0 flex-1 px-5 pb-4">{children}</div>
        {footer && <div className="shrink-0 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>
  );
}
