"use client";
// One conversation in Text or Voice (Live) mode. /chat?id=… opens Text; /live opens the call.
// The call lives above the mode switch, so it keeps running while the student reads the chat,
// and every turn lands in this conversation (created on the first turn).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HistoryItem } from "@/lib/types";
import { conversations, uid, useConversation } from "@/lib/ui/history";
import { levelHint, usePrefs, type Mode } from "@/lib/ui/prefs";
import { useVoiceCall } from "@/lib/ui/use-voice-call";
import { isDemo } from "@/lib/ui/voice-engine";
import AppShell from "./AppShell";
import TextChat from "./TextChat";
import VoiceCall from "./VoiceCall";

export interface CallSummary {
  ms: number;
  exchanges: number;
}

export default function ConversationScreen({ initialMode }: { initialMode: Mode }) {
  const prefs = usePrefs();
  const { lang, exam, profile, ready } = prefs;
  const router = useRouter();
  const [mode, setModeState] = useState<Mode>(initialMode);
  const [id, setId] = useState<string | null>(null);
  const [boot, setBoot] = useState(false);
  const [demo, setDemo] = useState(false);
  const [prefill, setPrefill] = useState<{ q: string; send: boolean } | null>(null);
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const convo = useConversation(id);
  const items = convo?.items ?? [];
  const idRef = useRef<string | null>(null);
  idRef.current = id;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    setDemo(isDemo());
    const sp = new URLSearchParams(window.location.search);
    const cid = sp.get("id");
    if (cid && conversations.get(cid)) setId(cid);
    const q = sp.get("q");
    if (q) setPrefill({ q, send: sp.get("send") === "1" });
    if (sp.get("mode") === "voice") setModeState("voice");
    setBoot(true);
  }, []);

  const syncUrl = useCallback((cid: string | null, m: Mode) => {
    const path = m === "voice" ? "/live" : "/chat";
    const demoQ = new URLSearchParams(window.location.search).get("demo");
    const qs = new URLSearchParams();
    if (cid) qs.set("id", cid);
    if (demoQ) qs.set("demo", demoQ);
    window.history.replaceState(null, "", path + (qs.toString() ? "?" + qs : ""));
  }, []);

  const append = useCallback(
    (item: HistoryItem) => {
      let cid = idRef.current;
      if (!cid) {
        cid = uid();
        idRef.current = cid;
        setId(cid);
      }
      conversations.append(cid, item);
      syncUrl(cid, item.via);
    },
    [syncUrl],
  );

  const call = useVoiceCall({
    lang,
    exam,
    level: levelHint(profile),
    name: profile?.name || undefined,
    demo,
    getHistory: useCallback(() => itemsRef.current, []),
    onTurn: append,
    onEnded: useCallback((ms: number, exchanges: number) => setSummary({ ms, exchanges }), []),
  });

  const setMode = (m: Mode) => {
    setModeState(m);
    prefs.setMode(m);
    if (m === "voice") setSummary(null);
    syncUrl(idRef.current, m);
  };
  const live = call.phase === "live";

  return (
    <AppShell hideNav={(live && mode === "voice") || mode === "text"}>
      {!ready || !boot ? (
        <div className="absolute inset-0 bg-bg" />
      ) : mode === "voice" ? (
        <VoiceCall
          lang={lang}
          call={call}
          name={profile?.name || undefined}
          demo={demo}
          onMode={setMode}
          title={convo?.title}
          summary={summary}
          onDismissSummary={() => setSummary(null)}
          turns={items.filter((i) => i.via === "voice" && i.at >= call.startedAt)}
        />
      ) : (
        <TextChat
          lang={lang}
          exam={exam}
          onExam={prefs.setExam}
          name={profile?.name || undefined}
          level={levelHint(profile)}
          readAloud={prefs.readAloud}
          items={items}
          onAppend={append}
          onRemove={(itemId) => idRef.current && conversations.removeItem(idRef.current, itemId)}
          autoSend={prefill?.send}
          onBack={() => (live ? setMode("voice") : router.push("/chats"))}
          call={call}
          demo={demo}
          prefill={prefill?.q ?? null}
          onMode={setMode}
        />
      )}
    </AppShell>
  );
}
