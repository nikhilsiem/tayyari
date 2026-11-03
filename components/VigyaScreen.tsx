"use client";
// The Vigya tab: Text and Voice modes over one shared conversation. The call lives here (above
// the mode switch) so it keeps running while the student reads the chat.
import { useCallback, useEffect, useRef, useState } from "react";
import { useHistory } from "@/lib/ui/history";
import { t } from "@/lib/ui/i18n";
import { levelHint, usePrefs, type Mode } from "@/lib/ui/prefs";
import { showToast } from "@/lib/ui/toast";
import { useVoiceCall } from "@/lib/ui/use-voice-call";
import { isDemo } from "@/lib/ui/voice-engine";
import AppShell from "./AppShell";
import TextChat from "./TextChat";
import VoiceCall, { fmtDuration } from "./VoiceCall";

export default function VigyaScreen() {
  const prefs = usePrefs();
  const { lang, exam, profile, mode, ready } = prefs;
  const history = useHistory();
  const [demo, setDemo] = useState(false);
  const [prefill, setPrefill] = useState<string | null>(null);
  const [forced, setForced] = useState<Mode | null>(null);
  const itemsRef = useRef(history.items);
  itemsRef.current = history.items;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    setDemo(isDemo());
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q");
    const m = sp.get("mode");
    if (q) {
      setPrefill(q);
      setForced("text");
      prefs.setMode("text");
    } else if (m === "text" || m === "voice") setForced(m);
    if (q || m) {
      sp.delete("q");
      sp.delete("mode");
      const rest = sp.toString();
      window.history.replaceState(null, "", "/" + (rest ? "?" + rest : ""));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const call = useVoiceCall({
    lang,
    exam,
    level: levelHint(profile),
    demo,
    getHistory: useCallback(() => itemsRef.current, []),
    onTurn: history.append,
    onEnded: useCallback((ms: number) => showToast(t(langRef.current, "callEnded", { d: fmtDuration(ms) })), []),
  });

  const current: Mode = forced ?? mode;
  const setMode = (m: Mode) => {
    setForced(null);
    prefs.setMode(m);
  };
  const live = call.phase === "live";

  return (
    <AppShell hideNav={live && current === "voice"}>
      {!ready || !history.ready ? (
        <div className="absolute inset-0 bg-bg" />
      ) : current === "voice" ? (
        <VoiceCall lang={lang} call={call} name={profile?.name || undefined} demo={demo} onMode={setMode} />
      ) : (
        <TextChat
          lang={lang}
          exam={exam}
          onExam={prefs.setExam}
          name={profile?.name || undefined}
          level={levelHint(profile)}
          readAloud={prefs.readAloud}
          history={history}
          call={call}
          demo={demo}
          prefill={prefill}
          onMode={setMode}
        />
      )}
    </AppShell>
  );
}
