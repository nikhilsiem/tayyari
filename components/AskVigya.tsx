"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { VIGYA } from "@/lib/persona";
import type { ChatMessage } from "@/lib/types";
import { askVigya } from "@/lib/client/ai";
import { ListenError, startListening, type ListenSession } from "@/lib/client/listen";
import { speak, stop as stopSpeaking, unlockAudio } from "@/lib/client/speech";
import { starters, t } from "@/lib/ui/i18n";
import { downscaleToJpeg } from "@/lib/ui/image";
import { levelHint, usePrefs } from "@/lib/ui/prefs";
import Avatar, { type AvatarState } from "./Avatar";
import ExamPicker from "./ExamPicker";
import Markdown from "./Markdown";
import Onboarding from "./Onboarding";
import TopBar from "./TopBar";
import { CameraIcon, CloseIcon, MicIcon, PlusIcon, ReplayIcon, SendIcon, StopIcon } from "./icons";

interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  image?: string;
  speak?: string;
  streaming?: boolean;
  error?: boolean;
}

const CHAT_KEY = "tayyari.chat";
const HOLD_MS = 350;
const uid = () => Math.random().toString(36).slice(2, 10);

export default function AskVigya() {
  const { lang, exam, profile, ready, setLang, setExam, setProfile } = usePrefs();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [model, setModel] = useState<{ text: string; progress: number } | null>(null);
  const levelRef = useRef(0);
  const genRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const sessionRef = useRef<ListenSession | null>(null);
  const downAtRef = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;

  // Restore chat (text only) and handle ?q= deep links from practice.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "[]") as Msg[];
      if (Array.isArray(saved)) setMsgs(saved.filter((m) => m && m.text));
    } catch {}
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setInput(q);
      window.history.replaceState(null, "", "/");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, []);
  useEffect(() => {
    if (msgs.some((m) => m.streaming)) return;
    try {
      const keep = msgs.slice(-30).map(({ image: _i, streaming: _s, ...m }) => m);
      localStorage.setItem(CHAT_KEY, JSON.stringify(keep));
    } catch {}
  }, [msgs]);

  // Keep the newest message in view.
  useEffect(() => {
    if (msgs.length === 0 && !interim) return;
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [msgs, interim]);

  const stopAll = useCallback(() => {
    stopSpeaking();
    levelRef.current = 0;
    setSpeakingId(null);
  }, []);

  const say = useCallback(
    async (id: string, text: string) => {
      if (!text) return;
      stopAll();
      setSpeakingId(id);
      try {
        await speak(text, lang, { onLevel: (l) => (levelRef.current = l) });
      } catch {
        /* speech is best-effort; the answer is on screen */
      } finally {
        levelRef.current = 0;
        setSpeakingId((cur) => (cur === id ? null : cur));
      }
    },
    [lang, stopAll],
  );

  const send = useCallback(
    async (rawText: string, img: string | null = image) => {
      const text = rawText.trim();
      if (!text && !img) return;
      stopAll();
      unlockAudio();
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      const gen = ++genRef.current;
      const user: Msg = { id: uid(), role: "user", text: text || t(lang, "photoAttached"), image: img ?? undefined };
      const bot: Msg = { id: uid(), role: "assistant", text: "", streaming: true };
      const history: ChatMessage[] = [...msgsRef.current, user]
        .filter((m) => !m.error)
        .slice(-12)
        .map((m, i, arr) => ({
          role: m.role,
          content: m.text,
          ...(m.image && i === arr.length - 1 ? { image: m.image } : {}),
        }));
      setMsgs((cur) => [...cur.map((m) => (m.streaming ? { ...m, streaming: false } : m)), user, bot]);
      setInput("");
      setImage(null);
      setNotice(null);
      setBusy(true);
      const patch = (p: Partial<Msg>) => setMsgs((cur) => cur.map((m) => (m.id === bot.id ? { ...m, ...p } : m)));
      try {
        const res = await askVigya(
          { messages: history, language: lang, exam, level: levelHint(profile) },
          {
            onToken: (_delta, display) => gen === genRef.current && patch({ text: display }),
            onModelProgress: (p) => setModel(p.progress >= 1 ? null : { text: p.text, progress: p.progress }),
            signal: ac.signal,
          },
        );
        if (gen !== genRef.current) return;
        setModel(null);
        patch({ text: res.display, speak: res.speak, streaming: false });
        setBusy(false);
        if (res.speak) void say(bot.id, res.speak);
      } catch {
        if (gen !== genRef.current) return;
        setModel(null);
        patch({ text: t(lang, "error"), streaming: false, error: true });
        setBusy(false);
      }
    },
    [image, lang, exam, profile, say, stopAll],
  );

  // ---- Push-to-talk: hold to talk, or tap to toggle ----
  const stopListening = useCallback(() => sessionRef.current?.stop(), []);
  const beginListening = useCallback(async () => {
    stopAll();
    unlockAudio();
    setInterim("");
    setNotice(null);
    setListening(true);
    const session = startListening(lang, {
      onInterim: setInterim,
      onState: (st) => st === "processing" && setInterim((cur) => cur || "…"),
    });
    sessionRef.current = session;
    try {
      const text = await session.result;
      if (sessionRef.current !== session) return;
      if (text) void send(text);
    } catch (e) {
      const code = e instanceof ListenError ? e.code : "";
      setNotice(t(lang, code === "unsupported" ? "micUnsupported" : "micError"));
    } finally {
      if (sessionRef.current === session) {
        sessionRef.current = null;
        setListening(false);
        setInterim("");
      }
    }
  }, [lang, send, stopAll]);

  const onMicDown = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (listening) {
      stopListening();
      downAtRef.current = 0;
      return;
    }
    downAtRef.current = performance.now();
    void beginListening();
  };
  const onMicUp = () => {
    if (downAtRef.current && performance.now() - downAtRef.current > HOLD_MS) stopListening();
    downAtRef.current = 0;
  };

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    try {
      setImage(await downscaleToJpeg(f, 1024));
    } catch {
      setNotice(t(lang, "error"));
    }
  };

  const streamingMsg = msgs.find((m) => m.streaming);
  const avatarState: AvatarState = listening
    ? "listening"
    : speakingId
      ? "speaking"
      : streamingMsg && !streamingMsg.text
        ? "thinking"
        : "idle";
  const lastBot = [...msgs].reverse().find((m) => m.role === "assistant" && m.speak);
  const empty = msgs.length === 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar lang={lang} onLang={setLang} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4">
        {/* Avatar + controls */}
        <section className={`z-20 -mx-4 bg-bg/95 px-4 pb-2 pt-3 backdrop-blur ${empty ? "" : "sticky top-[57px] border-b border-border"}`}>
          <div className={`mx-auto flex items-center gap-4 ${empty ? "max-w-sm flex-col" : "max-w-3xl"}`}>
            <Avatar
              portrait={VIGYA.portrait}
              mouth={VIGYA.mouth}
              eyes={VIGYA.eyes}
              levelRef={levelRef}
              state={avatarState}
              alt={VIGYA.name}
              zoom={empty ? 1.3 : 2.3}
              className={empty ? "aspect-square w-full max-w-[16.5rem]" : "h-28 w-24 shrink-0 !rounded-2xl"}
            />
            <div className={`min-w-0 flex-1 ${empty ? "w-full text-center" : ""}`}>
              <div className={`flex items-center gap-2 ${empty ? "justify-center" : ""}`}>
                <h1 className="text-xl font-extrabold">{VIGYA.name}</h1>
                <span className="text-sm text-muted" aria-live="polite">
                  {listening ? t(lang, "micListening").split("…")[0] + "…" : speakingId ? t(lang, "speaking") : avatarState === "thinking" ? t(lang, "thinking") : ""}
                </span>
              </div>
              {empty && <p className="text-sm text-muted">{t(lang, "tagline")}</p>}
              <div className={`mt-2 flex flex-wrap items-center gap-2 ${empty ? "justify-center" : ""}`}>
                <ExamPicker lang={lang} exam={exam} onExam={setExam} />
                {speakingId ? (
                  <button type="button" onClick={stopAll} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-bold">
                    <StopIcon className="h-4 w-4" /> {t(lang, "stop")}
                  </button>
                ) : lastBot ? (
                  <button type="button" onClick={() => say(lastBot.id, lastBot.speak!)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-bold">
                    <ReplayIcon className="h-4 w-4" /> {t(lang, "replay")}
                  </button>
                ) : null}
                {!empty && (
                  <button
                    type="button"
                    onClick={() => {
                      genRef.current++;
                      abortRef.current?.abort();
                      stopAll();
                      setBusy(false);
                      setMsgs([]);
                    }}
                    aria-label={t(lang, "newChat")}
                    title={t(lang, "newChat")}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card"
                  >
                    <PlusIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
          {model && (
            <div className="mx-auto mt-3 max-w-md" role="status">
              <div className="mb-1 text-xs text-muted">{t(lang, "modelLoading", { p: Math.round(model.progress * 100) })}</div>
              <div className="progress" aria-hidden>
                <div style={{ width: `${Math.max(2, model.progress * 100)}%` }} />
              </div>
            </div>
          )}
        </section>

        {/* Conversation */}
        <div ref={listRef} className="flex flex-1 flex-col gap-3 py-3" aria-live="polite">
          {empty && (
            <>
              <div className="card p-4 text-[0.97rem]">{t(lang, "hello")}</div>
              <div>
                <h2 className="mb-2 text-sm font-bold text-muted">{t(lang, "tryAsking")}</h2>
                <div className="flex flex-col gap-2">
                  {starters(lang, exam).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q, null)}
                      className="min-h-12 rounded-2xl border border-border bg-card px-4 py-2.5 text-left text-[0.95rem] hover:border-accent"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-bubble-user px-4 py-2.5">
                {m.image && <img src={m.image} alt={t(lang, "photo")} className="mb-2 max-h-48 rounded-xl" />}
                <div className="whitespace-pre-wrap break-words">{m.text}</div>
              </div>
            ) : (
              <div key={m.id} className={`card max-w-full px-4 py-3 ${m.error ? "border-danger text-danger" : ""}`}>
                {m.text ? (
                  <Markdown text={m.text} streaming={m.streaming} />
                ) : (
                  <div className="thinking-bubble w-fit !shadow-none" aria-label={t(lang, "thinking")}>
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>
            ),
          )}
          {listening && (
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md border-2 border-dashed border-accent-2 px-4 py-2.5 text-muted">
              {interim || "…"}
            </div>
          )}
        </div>
      </main>

      {/* Composer */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-bg/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-3xl px-3 pt-2">
          {notice && (
            <div role="alert" className="mb-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              {notice}
            </div>
          )}
          {image && (
            <div className="mb-2 flex items-center gap-2">
              <img src={image} alt={t(lang, "photoAttached")} className="h-14 w-14 rounded-lg object-cover" />
              <span className="text-sm text-muted">{t(lang, "photoAttached")}</span>
              <button type="button" onClick={() => setImage(null)} aria-label={t(lang, "removePhoto")} className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full">
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
          )}
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void send(input);
            }}
          >
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ""))} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label={t(lang, "photo")}
              title={t(lang, "photo")}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-card"
            >
              <CameraIcon />
            </button>
            <label className="min-w-0 flex-1">
              <span className="sr-only">{t(lang, "placeholder")}</span>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (!busy) void send(input);
                  }
                }}
                placeholder={t(lang, "placeholder")}
                className="block max-h-32 min-h-12 w-full resize-none rounded-3xl border border-border bg-card px-4 py-3 text-base leading-6"
              />
            </label>
            {input.trim() || image ? (
              <button
                type="submit"
                disabled={busy}
                aria-label={t(lang, "send")}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-strong text-on-accent disabled:opacity-50"
              >
                <SendIcon />
              </button>
            ) : null}
          </form>
          <div className="flex flex-col items-center pb-1 pt-2">
            <button
              type="button"
              className="mic-btn inline-flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent-strong text-on-accent shadow-lg disabled:opacity-50"
              data-active={listening}
              aria-pressed={listening}
              aria-label={listening ? t(lang, "micListening") : t(lang, "micHold")}
              disabled={busy && !listening}
              onPointerDown={onMicDown}
              onPointerUp={onMicUp}
              onPointerCancel={onMicUp}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  if (listening) stopListening();
                  else void beginListening();
                }
              }}
            >
              {listening ? <StopIcon className="h-8 w-8" /> : <MicIcon className="h-8 w-8" />}
            </button>
            <span className="mt-1 text-xs text-muted">{listening ? t(lang, "micListening") : t(lang, "micHold")}</span>
          </div>
        </div>
      </div>

      {ready && !profile && <Onboarding lang={lang} onLang={setLang} initialExam={exam} onDone={setProfile} />}
    </div>
  );
}
