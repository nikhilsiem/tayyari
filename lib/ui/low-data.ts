"use client";
// "Voice only" (low-bandwidth) mode for calls on a weak 4G connection: no hosted video avatar and a still photo instead
// of the animated face. Speech is MP3 and streams sentence by sentence, so the call itself needs little data.
// Default: on when the browser reports Data Saver or a 2G/3G-class connection; the student's own choice wins.
import { useCallback, useEffect, useState } from "react";
import { readFlag, writeFlag } from "./prefs";

const KEY = "lowData"; // 0 = automatic, 1 = on, 2 = off

interface NetInfo {
  saveData?: boolean;
  effectiveType?: string;
}

export function slowNetwork(): boolean {
  const c = (navigator as Navigator & { connection?: NetInfo }).connection;
  return !!c && (c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType ?? ""));
}

export function lowDataOn(): boolean {
  if (typeof window === "undefined") return false;
  const v = readFlag(KEY);
  return v === 1 || (v === 0 && slowNetwork());
}

export function useLowData(): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(lowDataOn()), []);
  const toggle = useCallback(() => {
    setOn((x) => {
      writeFlag(KEY, x ? 2 : 1);
      return !x;
    });
  }, []);
  return [on, toggle];
}
