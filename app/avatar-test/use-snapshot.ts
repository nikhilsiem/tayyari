"use client";
import { useSyncExternalStore } from "react";
import type { SimliLink, SimliSnapshot } from "@/lib/client/simli";

const OFF: SimliSnapshot = { status: "off", remainingMin: null, connectedAt: 0 };
const noop = () => () => {};

/** Snapshot of an explicit link (the test page builds its own). */
export function useSimliSnapshotOf(link: SimliLink | null): SimliSnapshot {
  return useSyncExternalStore(
    link ? (cb) => link.subscribe(cb) : noop,
    () => link?.snapshot() ?? OFF,
    () => OFF,
  );
}
