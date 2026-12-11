"use client";
// Text mode: a polished chat over the shared history. Voice turns from calls appear here with a
// "from your call" badge. Streams via askVigya (mode "text"); each answer can be played aloud.
import { detectLanguage } from "@/lib/language-detect";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTeacher } from "@/lib/ui/teacher";
import type { ChatMessage, Exam, HistoryItem, LanguageCode, Subject } from "@/lib/types";
import { askVigya, VigyaError } from "@/lib/client/ai";
import { ListenError, startListening, type ListenSession } from "@/lib/client/listen";
import { speak, stop as stopSpeaking, unlockAudio } from "@/lib/client/speech";
import { demoAsk } from "@/lib/ui/demo-ask";
import { uid } from "@/lib/ui/history";
import { starters, t } from "@/lib/ui/i18n";
import { downscaleToJpeg } from "@/lib/ui/image";
import type { Mode } from "@/lib/ui/prefs";
import type { VoiceCall } from "@/lib/ui/use-voice-call";
import ExamPicker from "./ExamPicker";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CameraIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ChevronLeftIcon,
  MicIcon,
  PauseIcon,
  PhoneEndIcon,
  PhoneIcon,
  PlayIcon,
  ReplayIcon,
  StopIcon,
} from "./icons";
import Markdown from "./Markdown";
import ReportAnswer from "./ReportAnswer";
import AskTeacher from "./AskTeacher";
import TeacherReplies from "./TeacherReplies";
import PracticeWith from "./PracticeWith";
import { FULL_ANSWER_REQUEST } from "@/lib/hold";
import { tw } from "@/lib/ui/i18n-twin";
import SourceLine from "./SourceLine";
import LanguageChip from "./LanguageChip";
import TeacherFace from "./TeacherFace";
import { tp } from "@/lib/ui/i18n-pilot";
import ModeSwitch from "./ModeSwitch";
import { CallTimer } from "./VoiceCall";

const SUBJECT_DOT: Record<Subject, string> = {
  physics: "#1f4fb8",
  chemistry: "#7a3db8",
  maths: "#d39e00",
  biology: "#1e7a3e",
};

/** Plain words to speak when an item has no spoken summary. */
function speakable(md: string): string {
  return md
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$([^$]+)\$/g, (_m, x: string) => x.replace(/\\[a-z]+/gi, " ").replace(/[{}^_\\]/g, " "))
    .replace(/[#*_`>|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);
}

const timeOf = (at: number) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

interface Props {
  lang: LanguageCode;
  exam: Exam;
  onExam: (e: Exam) => void;
  name?: string;
  level?: string;
  readAloud: boolean;
  items: HistoryItem[];
  onAppend: (item: HistoryItem) => void;
  onRemove: (id: string) => void;
  autoSend?: boolean;
  onBack: () => void;
  call: VoiceCall;
  demo: boolean;
  prefill: string | null;
  onMode: (m: Mode) => void;
}

export default function TextChat({ lang, exam, onExam, name, level, readAloud, items, onAppend, onRemove, autoSend, onBack, call, demo, prefill, onMode }: Props) {
  const { teacher } = useTeacher();
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: string; content: string } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [model, setModel] = useState<{ progress: number } | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [subject, setSubject] = useState<Subject | "all">("all");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // Home's "Ask from a photo" opens /chat?photo=1: the browser only opens the camera on a tap, so point at the button.
  const [photoHint, setPhotoHint] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("photo") === "1") setPhotoHint(true);
  }, []);
  const abortRef = useRef<AbortController | null>(null);
  const genRef = useRef(0);
  const listenRef = useRef<ListenSession | null>(null);
  /** What the mic heard last and in which language, so the reply follows the language spoken (lib/stt-language.ts). */
  const heardRef = useRef<{ text: string; language: LanguageCode } | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const onCall = call.phase === "live";
  const busy = !!pending;

  useEffect(() => {
    if (!prefill) return;
    if (autoSend) sendRef.current(prefill);
    else {
      setInput(prefill);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  // Auto-grow the composer.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  // Stick to the bottom while the student is there.
  const stick = useRef(true);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // The welcome screen starts at the top (it can be taller than the screen); a conversation sticks to the bottom.
    if (items.length === 0 && !pending) el.scrollTop = 0;
    else if (stick.current) el.scrollTop = el.scrollHeight;
  }, [items, pending, failed]);
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stick.current = near;
    setAtBottom(near);
  };
  const toBottom = () => {
    const el = scrollRef.current;
    stick.current = true;
    el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const stopPlay = useCallback(() => {
    stopSpeaking();
    setPlayingId(null);
  }, []);
  useEffect(() => () => (stopSpeaking(), abortRef.current?.abort(), listenRef.current?.cancel()), []);

  const play = useCallback(
    async (id: string, text: string) => {
      if (!text) return;
      stopSpeaking();
      unlockAudio();
      setPlayingId(id);
      try {
        await speak(text, detectLanguage(text, lang)); // the voice follows the script of the reply
      } catch {
        /* best effort: the answer is on screen */
      } finally {
        setPlayingId((cur) => (cur === id ? null : cur));
      }
    },
    [lang],
  );

  const ask = useCallback(
    async (convo: HistoryItem[]) => {
      stopPlay();
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      const gen = ++genRef.current;
      const id = uid();
      setPending({ id, content: "" });
      setFailed(null);
      setNotice(null);
      stick.current = true;
      // A message the mic heard keeps the language it was heard in; a typed one follows the picker.
      const said = convo[convo.length - 1];
      const heard = heardRef.current;
      heardRef.current = null;
      const language = heard && said?.role === "user" && said.content.includes(heard.text) ? detectLanguage(said.content, lang, heard.language) : lang;
      const messages: ChatMessage[] = convo.slice(-12).map((m, i, arr) => ({
        role: m.role,
        content: m.content,
        ...(m.image && i === arr.length - 1 ? { image: m.image } : {}),
      }));
      try {
        const onToken = (display: string) => gen === genRef.current && setPending({ id, content: display });
        const res = demo
          ? await demoAsk(onToken, ac.signal)
          : await askVigya(
              { messages, language, exam, level, mode: "text" },
              {
                onToken: (_d, display) => onToken(display),
                onModelProgress: (p) => setModel(p.progress >= 1 ? null : { progress: p.progress }),
                signal: ac.signal,
              },
            );
        if (gen !== genRef.current) return;
        setModel(null);
        setPending(null);
        onAppend({ id, role: "assistant", content: res.display, ...(res.speak ? { speak: res.speak } : {}), ...("grounding" in res && res.grounding ? { grounding: res.grounding } : {}), via: "text", at: Date.now() });
        if (readAloud && res.speak) void play(id, res.speak);
      } catch (e) {
        if (gen !== genRef.current) return;
        setModel(null);
        setPending(null);
        if ((e as VigyaError)?.code === "aborted") return;
        setFailed(e instanceof VigyaError && e.code === "daily_limit" ? tp(lang, "dailyLimit") : e instanceof VigyaError && e.code === "rate_limited" ? e.message : t(lang, "error"));
      }
    },
    [demo, exam, onAppend, lang, level, play, readAloud, stopPlay],
  );

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text && !image) return;
    if (onCall) {
      call.sendText(text);
      setInput("");
      return;
    }
    unlockAudio();
    const user: HistoryItem = { id: uid(), role: "user", content: text || t(lang, "photoAttached"), ...(image ? { image } : {}), via: "text", at: Date.now() };
    onAppend(user);
    setInput("");
    setImage(null);
    void ask([...itemsRef.current, user]);
  };

  const sendRef = useRef(send);
  sendRef.current = send;

  const retry = (assistantId?: string) => {
    const list = itemsRef.current;
    if (!assistantId) return void ask(list);
    const i = list.findIndex((h) => h.id === assistantId);
    if (i < 0) return;
    onRemove(assistantId);
    void ask(list.slice(0, i));
  };

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    } catch {}
  };

  const dictate = async () => {
    if (dictating) return listenRef.current?.stop();
    stopPlay();
    setNotice(null);
    setDictating(true);
    const base = input;
    let heard: LanguageCode | null = null;
    let other = false;
    const s = startListening(lang, { onInterim: (x) => setInput((base ? base + " " : "") + x), onLanguage: (l, fallback) => ((heard = l), (other = !!fallback)) });
    listenRef.current = s;
    try {
      const text = await s.result;
      heardRef.current = text && heard ? { text, language: heard } : null;
      if (text && other) setNotice(t(lang, "heardOther"));
      if (text) setInput((base ? base + " " : "") + text);
      else setInput(base);
      inputRef.current?.focus();
    } catch (e) {
      setInput(base);
      setNotice(t(lang, e instanceof ListenError && e.code === "unsupported" ? "micUnsupported" : "micError"));
    } finally {
      if (listenRef.current === s) listenRef.current = null;
      setDictating(false);
    }
  };

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    try {
      setImage(await downscaleToJpeg(f, 1024));
    } catch {
      setNotice(t(lang, "error"));
    }
  };

  const empty = items.length === 0 && !pending;
  const lastAssistant = [...items].reverse().find((h) => h.role === "assistant");
  const vigyaBusy = !!playingId || (onCall && call.state === "speaking");
  // A tutor's own subjects only: a physics tutor's chat does not suggest chemistry questions.
  const allStarters = starters(lang, exam);
  const own = allStarters.filter((s) => teacher.subjects?.includes(s.subject as never));
  const all = own.length ? own : allStarters;
  const subjects = [...new Set(all.map((s) => s.subject))];
  const shown = subject === "all" ? all : all.filter((s) => s.subject === subject);

  const statusLine = vigyaBusy ? (
    <span className="inline-flex items-center gap-1.5 text-accent-2">
      <span className="eq" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {t(lang, "speaking")}
    </span>
  ) : pending ? (
    <span className="text-accent-2">{t(lang, "thinking")}</span>
  ) : (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
      {t(lang, "online")}
    </span>
  );

  return (
    <div className="absolute inset-0 flex flex-col bg-bg">
      {/* Header */}
      <header className="glass relative z-20 flex shrink-0 items-center gap-2 border-b border-border px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onBack} aria-label={t(lang, "back")} className="press inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-fg">
          <ChevronLeftIcon className="h-6 w-6" />
        </button>
        <span className={`relative shrink-0 rounded-full ${vigyaBusy ? "speak-ring" : ""}`}>
          <TeacherFace t={teacher} alt="" size={42} className="h-[42px] w-[42px] rounded-full object-cover object-[50%_28%]" />
          {!vigyaBusy && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-bg bg-success" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-base font-extrabold tracking-tight">
              {teacher.name} <span className="rounded bg-highlight-soft px-1.5 align-middle text-[0.65rem] font-bold text-fg">{teacher.builtin || teacher.house ? t(lang, "aiTutor") : t(lang, "aiReplica", { name: teacher.name })}</span>
            </h1>
            {demo && <span className="rounded bg-accent-soft px-1 text-[0.65rem] font-bold uppercase text-accent-strong">{t(lang, "demoMode")}</span>}
          </div>
          <div className="truncate text-xs text-muted" aria-live="polite">
            {statusLine}
          </div>
        </div>
        <ModeSwitch lang={lang} mode="text" onMode={onMode} />
      </header>

      {onCall && (
        <div className="relative z-10 flex shrink-0 items-center gap-2 bg-accent-2 px-3 py-1.5 text-on-accent-2">
          <span className="relative inline-flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-current" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-bold">
            {t(lang, "onCall")} · <CallTimer since={call.startedAt} />
          </span>
          <button type="button" onClick={() => onMode("voice")} className="press inline-flex min-h-9 items-center gap-1 rounded-full bg-white/20 px-3 text-sm font-bold">
            <PhoneIcon className="h-4 w-4" /> {t(lang, "backToCall")}
          </button>
          <button type="button" onClick={call.end} aria-label={t(lang, "endCallLabel")} className="press inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#c62828] text-white">
            <PhoneEndIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Conversation */}
      <div ref={scrollRef} onScroll={onScroll} className="scroll-area relative min-h-0 flex-1">
        <div className="flex min-h-full flex-col gap-3 px-4 py-4">
          {empty && (
            <div className="fade-up flex flex-1 flex-col">
              <div className="flex flex-col items-center pt-4 text-center">
                <span className="relative">
                  <TeacherFace t={teacher} alt="" size={88} className="h-[88px] w-[88px] rounded-full object-cover object-[50%_28%] shadow-[var(--shadow)] ring-4 ring-card" />
                  <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-[3px] border-card bg-success" aria-hidden />
                </span>
                <h2 className="mt-3 text-[1.35rem] font-extrabold leading-snug tracking-tight">{t(lang, "greeting", { n: name ? `, ${name}` : "" })}</h2>
                <p className="mt-1 max-w-xs text-[0.95rem] text-muted">{t(lang, "greetingBody")}</p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <ExamPicker lang={lang} exam={exam} onExam={(e) => (onExam(e), setSubject("all"))} />
                  <LanguageChip />
                </div>
              </div>
              <h3 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, "tryAsking")}</h3>
              <div className="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label={t(lang, "subject")}>
                {(["all", ...subjects] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={subject === s}
                    onClick={() => setSubject(s)}
                    className={`press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${
                      subject === s ? "border-fg bg-fg text-bg" : "border-border bg-card"
                    }`}
                  >
                    {s !== "all" && <span className="h-2 w-2 rounded-full" style={{ background: SUBJECT_DOT[s] }} aria-hidden />}
                    {t(lang, s)}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                {shown.map((s) => (
                  <button
                    key={s.q}
                    type="button"
                    onClick={() => send(s.q)}
                    className="press card flex min-h-14 items-center gap-3 px-4 py-3 text-left text-[0.95rem] hover:border-accent"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="mb-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                        <span className="h-2 w-2 rounded-full" style={{ background: SUBJECT_DOT[s.subject] }} aria-hidden />
                        {t(lang, s.subject)}
                      </span>
                      {s.q}
                    </span>
                    <ArrowUpIcon className="h-4 w-4 shrink-0 rotate-45 text-muted" />
                  </button>
                ))}
              </div>
              <PracticeWith lang={lang} teacherName={teacher.name} onStart={send} />
            </div>
          )}

          <TeacherReplies lang={lang} teacherId={teacher.id} teacherName={teacher.name} teacher={teacher} enabled={!teacher.builtin && !teacher.house} />

          {items.map((m, i) => {
            const prev = items[i - 1];
            const callStart = m.via === "voice" && prev?.via !== "voice";
            const divider = callStart || (prev && m.at - prev.at > 30 * 60 * 1000);
            return (
              <div key={m.id} className="flex flex-col gap-3">
                {divider && (
                  <div className="my-1 flex items-center gap-3 text-xs font-semibold text-muted" role="separator">
                    <span className="h-px flex-1 bg-border" />
                    {callStart && <PhoneIcon className="h-3.5 w-3.5" />}
                    {callStart ? `${t(lang, "callDivider")} · ${timeOf(m.at)}` : timeOf(m.at)}
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}
                {m.role === "user" ? (
                  <div className="bubble-in ml-auto flex max-w-[86%] flex-col items-end">
                    {m.via === "voice" && <VoiceBadge lang={lang} />}
                    {m.heardOther && <span className="translated-chip mb-1">{t(lang, "translated")}</span>}
                    <div className={`rounded-[22px] rounded-br-md px-4 py-2.5 ${m.heardOther ? "border-2 border-dashed border-accent bg-surface text-fg" : "bg-bubble-user text-bubble-user-fg"}`}>
                      {m.image && <img src={m.image} alt={t(lang, "photo")} className="mb-2 max-h-56 rounded-2xl" />}
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>
                    </div>
                    {m.heardOther && <p className="mt-1 max-w-[30ch] text-right text-sm text-muted">{t(lang, "heardOther")}</p>}
                  </div>
                ) : (
                  <div className="bubble-in flex max-w-full gap-2">
                    <TeacherFace t={teacher} alt="" size={28} className="mt-1 h-7 w-7 shrink-0 rounded-full object-cover object-[50%_28%]" />
                    <div className="min-w-0 flex-1">
                      {m.via === "voice" && <VoiceBadge lang={lang} />}
                      <div className="rounded-[22px] rounded-tl-md border border-border bg-card px-4 py-3 shadow-[var(--shadow-sm)]">
                        <Markdown text={m.content} />
                      </div>
                      {m.grounding && <SourceLine g={m.grounding} teacherName={teacher.name} builtin={teacher.builtin} />}
                      <div className="mt-1 flex items-center gap-0.5 text-muted">
                        <MsgAction
                          label={playingId === m.id ? t(lang, "pause") : t(lang, "listen")}
                          onClick={() => (playingId === m.id ? stopPlay() : play(m.id, m.speak || speakable(m.content)))}
                          disabled={onCall}
                          active={playingId === m.id}
                        >
                          {playingId === m.id ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                        </MsgAction>
                        <MsgAction label={copiedId === m.id ? t(lang, "copied") : t(lang, "copy")} onClick={() => copy(m.id, m.content)}>
                          {copiedId === m.id ? <CheckIcon className="h-4 w-4 text-success" /> : <CopyIcon className="h-4 w-4" />}
                        </MsgAction>
                        <ReportAnswer
                          lang={lang}
                          messageId={m.id}
                          question={items.slice(0, i).reverse().find((x) => x.role === "user")?.content ?? ""}
                          answer={m.content}
                          mode={m.via}
                        />
                        {!teacher.builtin && !teacher.house && (
                          <AskTeacher lang={lang} teacherId={teacher.id} teacherName={teacher.name} question={items.slice(0, i).reverse().find((x) => x.role === "user")?.content ?? ""} answer={m.content} />
                        )}
                        {m.id === lastAssistant?.id && m.via === "text" && !pending && !onCall && (
                          <MsgAction label={t(lang, "retry")} onClick={() => retry(m.id)}>
                            <ReplayIcon className="h-4 w-4" />
                          </MsgAction>
                        )}
                      </div>
                      {/* Hints first (the teacher's setting): the full worked solution is one tap away, never forced. */}
                      {teacher.hintsFirst && m.id === lastAssistant?.id && !pending && m.grounding?.kind !== "held" && !/\*\*Final answer/i.test(m.content) && (
                        <button type="button" onClick={() => send(FULL_ANSWER_REQUEST)} className="press mt-1 inline-flex min-h-11 items-center rounded-full border border-border-strong/50 bg-card px-4 text-sm font-bold">
                          {tw(lang, "showFull")}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {pending && (
            <div className="bubble-in flex gap-2">
              <TeacherFace t={teacher} alt="" size={28} className="mt-1 h-7 w-7 shrink-0 rounded-full object-cover object-[50%_28%]" />
              <div className="min-w-0 flex-1 rounded-[22px] rounded-tl-md border border-border bg-card px-4 py-3 shadow-[var(--shadow-sm)]">
                {pending.content ? (
                  <Markdown text={pending.content} streaming />
                ) : (
                  <span className="typing" role="status" aria-label={t(lang, "thinking")}>
                    <span />
                    <span />
                    <span />
                  </span>
                )}
                {model && (
                  <div className="mt-2" role="status">
                    <div className="mb-1 text-xs text-muted">{t(lang, "modelLoading", { p: Math.round(model.progress * 100) })}</div>
                    <div className="progress" aria-hidden>
                      <div style={{ width: `${Math.max(2, model.progress * 100)}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {failed && (
            <div role="alert" className="bubble-in ml-9 flex flex-wrap items-center gap-2 rounded-2xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger">
              <span className="min-w-0 flex-1">{failed}</span>
              <button type="button" onClick={() => retry()} className="press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-card px-3 font-bold text-fg">
                <ReplayIcon className="h-4 w-4" /> {t(lang, "retry")}
              </button>
            </div>
          )}
        </div>
      </div>

      {!atBottom && (
        <button
          type="button"
          onClick={toBottom}
          aria-label={t(lang, "jumpLatest")}
          className="fade-up press absolute bottom-[92px] left-1/2 z-20 inline-flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card text-fg shadow-[var(--shadow)]"
        >
          <ArrowDownIcon className="h-5 w-5" />
        </button>
      )}

      {/* Composer */}
      <div className="relative z-20 shrink-0 border-t border-border bg-bg px-3 pb-2.5 pt-2">
        {notice && (
          <div role="alert" className="mb-2 flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label={t(lang, "close")} className="inline-flex h-9 w-9 items-center justify-center rounded-full">
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        )}
        {image && (
          <div className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-2 p-1.5 pr-1">
            <img src={image} alt={t(lang, "photoAttached")} className="h-12 w-12 rounded-xl object-cover" />
            <span className="flex-1 text-sm font-semibold text-muted">{t(lang, "photoAttached")}</span>
            <button type="button" onClick={() => setImage(null)} aria-label={t(lang, "removePhoto")} className="press inline-flex h-11 w-11 items-center justify-center rounded-full">
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        )}
        <form
          className="flex items-end gap-1.5 rounded-[26px] border border-border bg-card p-1.5 shadow-[var(--shadow-sm)] focus-within:border-accent-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy || onCall) send(input);
          }}
        >
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ""))} />
          {!onCall && (
            <button
              type="button"
              onClick={() => (setPhotoHint(false), fileRef.current?.click())}
              aria-label={t(lang, "attachPhoto")}
              title={t(lang, "attachPhoto")}
              className={`press inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${photoHint ? "photo-hint bg-accent-strong text-on-accent" : "text-muted hover:bg-surface-2 hover:text-fg"}`}
            >
              <CameraIcon className="h-[22px] w-[22px]" />
            </button>
          )}
          <label className="min-w-0 flex-1">
            <span className="sr-only">{t(lang, "placeholder")}</span>
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (!busy || onCall) send(input);
                }
              }}
              placeholder={dictating ? t(lang, "micListening") : onCall ? t(lang, "typeIntoCallPh") : t(lang, "placeholder")}
              className={`block max-h-40 min-h-11 w-full resize-none bg-transparent px-2 py-2.5 text-base leading-6 outline-none ${onCall ? "pl-3" : ""}`}
            />
          </label>
          {input.trim() || image ? (
            <button
              type="submit"
              disabled={busy && !onCall}
              aria-label={t(lang, "send")}
              className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-strong text-on-accent disabled:opacity-45"
            >
              <ArrowUpIcon className="h-5 w-5" />
            </button>
          ) : !onCall ? (
            <button
              type="button"
              onClick={dictate}
              aria-label={dictating ? t(lang, "dictateStop") : t(lang, "dictate")}
              aria-pressed={dictating}
              className={`press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                dictating ? "mic-live bg-accent-strong text-on-accent" : "text-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              {dictating ? <StopIcon className="h-5 w-5" /> : <MicIcon className="h-[22px] w-[22px]" />}
            </button>
          ) : null}
        </form>
      </div>

    </div>
  );
}

function VoiceBadge({ lang }: { lang: LanguageCode }) {
  return (
    <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-accent-2-soft px-2 py-0.5 text-[0.7rem] font-bold text-accent-2">
      <MicIcon className="h-3 w-3" />
      {t(lang, "fromCall")}
    </span>
  );
}

function MsgAction({ label, onClick, children, disabled, active }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`press inline-flex h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2 hover:text-fg disabled:opacity-35 ${active ? "text-accent-2" : ""}`}
    >
      {children}
    </button>
  );
}

