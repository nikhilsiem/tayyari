"use client";
/** Fire-and-forget toast; AppShell renders it (aria-live). */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent("tayyari:toast", { detail: message }));
}
