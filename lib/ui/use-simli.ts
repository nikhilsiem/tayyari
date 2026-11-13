"use client";
import { useSyncExternalStore } from "react";
import { getSimliLink, type SimliSnapshot } from "@/lib/client/simli";

const OFF: SimliSnapshot = { status: "off", remainingMin: null, connectedAt: 0 };
const noop = () => () => {};

/** Live status of the hosted avatar link (always "off" in canvas mode). */
export function useSimliSnapshot(): SimliSnapshot {
  const link = getSimliLink();
  return useSyncExternalStore(
    link ? (cb) => link.subscribe(cb) : noop,
    () => link?.snapshot() ?? OFF,
    () => OFF,
  );
}
