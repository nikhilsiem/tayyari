"use client";
// Keeps a signed-in student's chats, practice progress and settings the same on all their devices.
// On start: fetch the server copy, merge with this device (lib/sync-merge.ts), save the result on both sides.
// Then: upload a few seconds after each local change. Photos stay on the device that took them.
// Signed out, or a student still waiting for a parent's consent: nothing leaves the device.
import { conversations, onLocalHistoryChange, type Conversation } from "./history";
import { PREF_KEYS, PREFS_AT_KEY } from "./prefs";
import { seedProgress } from "./progress";
import {
  keepLocalPhotos,
  mergeConversations,
  mergePrefs,
  mergeProgress,
  sameJson,
  withoutPhotos,
  type ConversationsDoc,
  type PrefsDoc,
  type ProgressDays,
} from "../sync-merge";

const PROGRESS_KEY = "tayyari.progress.v1";
const DEBOUNCE_MS = 4000;

function readProgress(): ProgressDays {
  try {
    return (JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "{}") as ProgressDays) || {};
  } catch {
    return {};
  }
}

function readPrefs(): PrefsDoc | null {
  const at = Number(localStorage.getItem(PREFS_AT_KEY) ?? 0);
  const values: Record<string, unknown> = {};
  for (const k of Object.values(PREF_KEYS)) {
    const v = localStorage.getItem(k);
    if (v !== null) values[k] = v; // stored as the raw JSON string
  }
  return Object.keys(values).length ? { at, values } : null;
}

function writePrefs(p: PrefsDoc) {
  try {
    for (const k of Object.values(PREF_KEYS)) {
      const v = p.values[k];
      if (typeof v === "string") localStorage.setItem(k, v);
    }
    localStorage.setItem(PREFS_AT_KEY, String(p.at));
  } catch {
    return;
  }
  window.dispatchEvent(new Event("tayyari:prefs"));
}

const localConversations = (): ConversationsDoc => ({ list: conversations.all(), deleted: conversations.deleted() });

async function put(kind: "conversations" | "progress" | "prefs", data: unknown): Promise<void> {
  await fetch("/api/auth/data", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, data }) }).catch(() => undefined);
}

let started = false;

/** Call once per page load (AppShell). Returns a stop function. */
export function startSync(): () => void {
  if (started || typeof window === "undefined") return () => undefined;
  started = true;
  let stopped = false;
  const cleanups: (() => void)[] = [];
  // What the server holds now, to skip uploads that would change nothing.
  const last: { conversations?: unknown; progress?: unknown; prefs?: unknown } = {};

  void (async () => {
    const me = (await fetch("/api/auth/me").then((r) => r.json()).catch(() => ({}))) as { signedIn?: boolean; status?: string };
    if (stopped || !me.signedIn || me.status !== "ok") return void (started = false);
    const res = await fetch("/api/auth/data").catch(() => null);
    if (stopped || !res?.ok) return void (started = false);
    const remote = (await res.json()) as { conversations?: ConversationsDoc; progress?: ProgressDays; prefs?: PrefsDoc };

    // Chats.
    const local = localConversations();
    const merged = mergeConversations({ list: withoutPhotos(local.list), deleted: local.deleted }, remote.conversations ?? { list: [], deleted: {} });
    conversations.replaceFromSync(keepLocalPhotos(merged.list, local.list) as Conversation[], merged.deleted);
    last.conversations = remote.conversations;
    if (!sameJson(merged, remote.conversations)) {
      await put("conversations", merged);
      last.conversations = merged;
    }

    // Practice progress.
    const progress = mergeProgress(readProgress(), remote.progress ?? {});
    if (!sameJson(progress, readProgress())) seedProgress(progress);
    if (!sameJson(progress, remote.progress)) await put("progress", progress);
    last.progress = progress;

    // Settings.
    const prefs = mergePrefs(readPrefs(), remote.prefs ?? null);
    if (prefs && !sameJson(prefs, readPrefs())) writePrefs(prefs);
    if (prefs && !sameJson(prefs, remote.prefs)) await put("prefs", prefs);
    last.prefs = prefs;

    if (stopped) return;
    // From now on: upload after local changes.
    const timers: Record<string, ReturnType<typeof setTimeout>> = {};
    const later = (kind: "conversations" | "progress" | "prefs", read: () => unknown) => {
      clearTimeout(timers[kind]);
      timers[kind] = setTimeout(() => {
        const data = read();
        if (!data || sameJson(data, last[kind])) return;
        last[kind] = data;
        void put(kind, data);
      }, DEBOUNCE_MS);
    };
    const onChats = () => later("conversations", () => {
      const l = localConversations();
      return { list: withoutPhotos(l.list), deleted: l.deleted };
    });
    const onProgress = () => later("progress", readProgress);
    const onPrefs = () => later("prefs", readPrefs);
    cleanups.push(onLocalHistoryChange(onChats));
    window.addEventListener("tayyari:progress", onProgress);
    window.addEventListener("tayyari:prefs", onPrefs);
    cleanups.push(() => window.removeEventListener("tayyari:progress", onProgress));
    cleanups.push(() => window.removeEventListener("tayyari:prefs", onPrefs));
    cleanups.push(() => Object.values(timers).forEach(clearTimeout));
  })();

  return () => {
    stopped = true;
    started = false;
    cleanups.forEach((f) => f());
  };
}
