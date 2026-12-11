"use client";
// Voice mode: an immersive "call with Vigya". No transcript on screen; state is shown through
// motion (ring, aura, shimmer, lips) plus one tiny label. Levels reach the DOM as CSS variables
// from a single rAF loop, so React renders only on state changes.
import SourceLine from "./SourceLine";
import LanguageChip from "./LanguageChip";
import SelfView from "./SelfView";
import { useEffect, useRef, useState } from "react";
import { VIGYA } from "@/lib/persona";
import { useTeacher } from "@/lib/ui/teacher";
import { LANGUAGES, type HistoryItem, type LanguageCode, type VoiceState } from "@/lib/types";
import { t, type DictKey } from "@/lib/ui/i18n";
import { readFlag, writeFlag, type Mode } from "@/lib/ui/prefs";
import { FATAL_VOICE_ERRORS } from "@/lib/ui/voice-engine";
import type { VoiceCall as Call } from "@/lib/ui/use-voice-call";
import Avatar, { type AvatarState } from "./Avatar";
import SimliAvatar, { SimliMeter } from "./SimliAvatar";
import { frameBoxes, useAvatarFrame } from "@/lib/client/avatar-frame";
import { getSimliLink } from "@/lib/client/simli";
import { useSimliSnapshot } from "@/lib/ui/use-simli";
import { useLowData } from "@/lib/ui/low-data";
import {
  CameraIcon,
  CaptionsIcon,
  ChatIcon,
  GlobeIcon,
  HandIcon,
  HeadphonesIcon,
  KeyboardIcon,
  MicIcon,
  MicOffIcon,
  PhoneEndIcon,
  PhoneIcon,
  SendIcon,
  SparkleIcon,
} from "./icons";
import Markdown from "./Markdown";
import ModeSwitch from "./ModeSwitch";
import Sheet from "./Sheet";
import { CALL_KEYS, callKeyAction, tk } from "@/lib/ui/call-keys";
import TeacherFace, { hasFace } from "./TeacherFace";

const LABEL: Record<VoiceState, DictKey> = {
  connecting: "vsConnecting",
  listening: "vsListening",
  hearing: "vsHearing",
  transcribing: "vsTranscribing",
  thinking: "thinking",
  speaking: "speaking",
  paused: "vsPaused",
  error: "vsErrorTitle",
};
const TONE: Record<VoiceState, string> = {
  connecting: "think",
  listening: "listen",
  hearing: "listen",
  transcribing: "think",
  thinking: "think",
  speaking: "speak",
  paused: "off",
  error: "error",
};
const AVATAR: Record<VoiceState, AvatarState> = {
  connecting: "idle",
  listening: "listening",
  hearing: "listening",
  transcribing: "thinking",
  thinking: "thinking",
  speaking: "speaking",
  paused: "idle",
  error: "idle",
};

export const fmtDuration = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function CallTimer({ since, className }: { since: number; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={`tabular-nums ${className ?? ""}`} role="timer" aria-live="off">
      {fmtDuration(now - since)}
    </span>
  );
}

function Primer({ lang, open, onClose, onStart }: { lang: LanguageCode; open: boolean; onClose: () => void; onStart: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (open) setStep(0);
  }, [open]);
  const steps = [
    { Icon: MicIcon, title: t(lang, "primerMicTitle"), body: t(lang, "primerMicBody") },
    { Icon: HeadphonesIcon, title: t(lang, "primerPhonesTitle"), body: t(lang, "primerPhonesBody") },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;
  return (
    <Sheet open={open} onClose={onClose} closeLabel={t(lang, "close")}>
      <div className="flex flex-col items-center pt-4 text-center" key={step}>
        <span className="fade-up relative inline-flex h-24 w-24 items-center justify-center rounded-full bg-accent-2-soft text-accent-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent-2/10 [animation-duration:2.4s]" aria-hidden />
          <s.Icon className="h-10 w-10" />
        </span>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, "primerStep", { i: step + 1, n: steps.length })}</p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight">{s.title}</h2>
        <p className="mt-2 max-w-xs text-[0.95rem] text-muted">{s.body}</p>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-accent-strong" : "w-1.5 bg-border"}`} />
          ))}
        </div>
        <button
          type="button"
          data-autofocus
          onClick={() => (last ? onStart() : setStep(step + 1))}
          className="press mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-accent-strong py-3.5 text-base font-bold text-on-accent"
        >
          {last && <PhoneIcon className="h-5 w-5" />}
          {last ? t(lang, "primerStart") : t(lang, "primerNext")}
        </button>
      </div>
    </Sheet>
  );
}

function TypeSheet({ lang, open, onClose, onSend }: { lang: LanguageCode; open: boolean; onClose: () => void; onSend: (s: string) => void }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t(lang, "typeSheetTitle")} closeLabel={t(lang, "close")}>
      <p className="text-sm text-muted">{t(lang, "typeSheetHint")}</p>
      <form
        className="mt-3 flex items-end gap-2 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t(lang, "typeSheetTitle")}</span>
          <textarea
            data-autofocus
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t(lang, "typeSheetPh")}
            className="block max-h-40 min-h-14 w-full resize-none rounded-2xl border border-border bg-bg px-4 py-3 text-base"
          />
        </label>
        <button type="submit" disabled={!text.trim()} aria-label={t(lang, "send")} className="press inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-strong text-on-accent disabled:opacity-40">
          <SendIcon className="h-5 w-5" />
        </button>
      </form>
    </Sheet>
  );
}

export default function VoiceCall({
  lang,
  call,
  name,
  demo,
  onMode,
  title,
  summary,
  onDismissSummary,
  turns = [],
}: {
  lang: LanguageCode;
  call: Call;
  name?: string;
  demo: boolean;
  onMode: (m: Mode) => void;
  title?: string;
  summary?: { ms: number; exchanges: number } | null;
  onDismissSummary?: () => void;
  /** This call's turns so far (voice items), shown in the desktop transcript panel. */
  turns?: HistoryItem[];
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [primer, setPrimer] = useState(false);
  const [typing, setTyping] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [camBlocked, setCamBlocked] = useState(false);
  const [captionsOff, setCaptionsOff] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const keysBtnRef = useRef<HTMLButtonElement>(null);
  const typeBtnRef = useRef<HTMLButtonElement>(null);
  // Closing a dialog puts keyboard focus back on the control that opens it.
  const closeKeys = () => (setKeysOpen(false), requestAnimationFrame(() => keysBtnRef.current?.focus()));
  const closeTyping = () => (setTyping(false), requestAnimationFrame(() => typeBtnRef.current?.focus()));
  const listRef = useRef<HTMLDivElement>(null);
  const live = call.phase === "live";
  const simliShown = useSimliSnapshot().status === "ready" && call.phase === "live";
  const { teacher } = useTeacher();
  const vigya = teacher.builtin;
  const [lowData, toggleLowData] = useLowData();
  const disclosure = vigya || teacher.house ? t(lang, "aiTutor") : t(lang, "aiReplica", { name: teacher.name });
  const vigyaFrame = useAvatarFrame();
  // Only Vigya has the hosted-video frame; a created teacher shows their own photo.
  const frame = vigya ? vigyaFrame : { src: null as string | null };
  const videoBoxes = frameBoxes(VIGYA);
  const st = call.state;
  const { caption, heard, heardOther } = call;
  // A long turn: after 4 s of speech the student can end it by tapping instead of waiting for silence.
  const [longTurn, setLongTurn] = useState(false);
  useEffect(() => {
    if (st !== "hearing") return setLongTurn(false);
    const id = setTimeout(() => setLongTurn(true), 4000);
    return () => clearTimeout(id);
  }, [st]);
  const fatal = live && st === "error" && FATAL_VOICE_ERRORS.has(call.detail ?? "");
  const micProblem = call.detail === "mic_denied" || call.detail === "no_microphone";

  const { preload } = call;
  useEffect(() => preload(), [preload]);

  // One rAF loop: smoothed levels -> CSS variables on the stage element.
  useEffect(() => {
    if (!live) return;
    const el = stageRef.current;
    if (!el) return;
    let raf = 0;
    let u = 0;
    let v = 0;
    let lu = -1;
    let lv = -1;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const tu = call.userLevelRef.current ?? 0;
      const tv = call.vigyaLevelRef.current ?? 0;
      u += (tu - u) * (tu > u ? 0.35 : 0.12);
      v += (tv - v) * (tv > v ? 0.4 : 0.15);
      if (Math.abs(u - lu) > 0.004) el.style.setProperty("--u", (lu = u).toFixed(3));
      if (Math.abs(v - lv) > 0.004) el.style.setProperty("--v", (lv = v).toFixed(3));
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [live, call.userLevelRef, call.vigyaLevelRef]);

  useEffect(() => setCaptionsOff(readFlag("captionsOff") === 1), []);
  const toggleCaptions = () => {
    const off = !captionsOff;
    setCaptionsOff(off);
    writeFlag("captionsOff", off ? 1 : 0);
  };
  // Keep the transcript panel at the newest line.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns.length, live]);

  const begin = () => {
    getSimliLink()?.unlockAudio(); // inside the tap (iOS autoplay for the hosted avatar's audio)
    if (readFlag("primerSeen")) call.start();
    else setPrimer(true);
  };

  const speaking = live && st === "speaking";

  // Keyboard control (see lib/ui/call-keys.ts). The latest values live in a ref so one listener serves the whole call.
  const keyState = useRef({ live, speaking, overlay: false, helpOpen: false, summary: !!summary, muted: call.muted, captionsOff, lowData });
  keyState.current = { live, speaking, overlay: primer || typing, helpOpen: keysOpen, summary: !!summary, muted: call.muted, captionsOff, lowData };
  const actions = useRef<Record<string, () => void>>({});
  actions.current = {
    start: () => !keyState.current.summary && begin(),
    interrupt: () => (call.interrupt(), setAnnounce(tk(lang, "interrupted"))),
    mute: () => (call.toggleMute(), setAnnounce(tk(lang, keyState.current.muted ? "unmuted" : "muted"))),
    type: () => setTyping(true),
    captions: () => (toggleCaptions(), setAnnounce(tk(lang, keyState.current.captionsOff ? "captionsOn" : "captionsOff"))),
    voiceOnly: () => (toggleLowData(), setAnnounce(tk(lang, keyState.current.lowData ? "voiceOnlyOff" : "voiceOnlyOn"))),
    help: () => setKeysOpen((o) => !o),
    closeHelp: closeKeys,
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const a = callKeyAction(
        { key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, repeat: e.repeat, targetTag: el?.tagName, targetEditable: !!el?.isContentEditable },
        keyState.current,
      );
      if (!a) return;
      e.preventDefault();
      actions.current[a]?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!live) (setKeysOpen(false), setCamOn(false), setCamBlocked(false));
  }, [live]);
  const label = live ? t(lang, st === "listening" && call.detail === "unclear" ? "vsUnclear" : LABEL[st]) : "";
  const errMsg =
    call.detail === "mic_denied" || call.detail === "no_microphone" ? t(lang, "errMic") : call.detail === "network" ? t(lang, "errNetwork") : t(lang, "errUnsupported");

  return (
    <div
      ref={stageRef}
      className="call-stage absolute inset-0 flex flex-col"
      data-state={live ? st : "idle"}
      data-tone={live ? TONE[st] : "listen"}
      data-dim={!live || st === "paused" || fatal ? "true" : "false"}
      data-panel={live ? "true" : "false"}
      style={{ ["--face-y" as string]: "43%" }}
      onClick={(e) => {
        if (speaking && e.target === e.currentTarget) call.interrupt();
      }}
    >
      <div className="call-backdrop" aria-hidden />
      <div className="call-portrait" aria-hidden={live ? undefined : true}>
        {lowData || !hasFace(teacher) ? (
          // Voice only: a still photo, no canvas animation and no hosted video stream. No photo: a round initials tile,
          // the same shape the student knows from the home screen, not a full-screen block of colour.
          hasFace(teacher) ? (
            <TeacherFace t={teacher} alt={teacher.name} className="h-full w-full object-cover object-[50%_28%]" />
          ) : (
            <div className="flex h-full w-full items-start justify-center pt-[18vh]">
              <TeacherFace t={teacher} alt={teacher.name} className="aspect-square w-40 rounded-full shadow-[var(--shadow)] ring-4 ring-white/20 [container-type:size]" />
            </div>
          )
        ) : (
          <>
            <Avatar
              key={teacher.id}
              portrait={frame.src ?? teacher.portrait}
              mouth={frame.src ? videoBoxes.mouth : teacher.mouth}
              eyes={frame.src ? videoBoxes.eyes : teacher.eyes}
              levelRef={call.vigyaLevelRef}
              userLevelRef={call.userLevelRef}
              captionRef={call.captionRef}
              state={live ? AVATAR[st] : "idle"}
              alt={teacher.name}
              fit="center"
              blinks={!vigya}
              videoFrame={frame.src || !vigya ? undefined : VIGYA.videoFrame}
              className="h-full w-full"
              paused={simliShown}
            />
            {vigya && <SimliAvatar live={live} userLevelRef={call.userLevelRef} levelRef={call.vigyaLevelRef} poster={VIGYA.portrait} />}
          </>
        )}
      </div>
      <div className="call-vignette" aria-hidden />
      <div className="call-dim" aria-hidden />
      {live && (
        <div className="voice-ring" aria-hidden>
          <i />
          <i />
        </div>
      )}
      <div className="aura" aria-hidden>
        <div className="aura-breath">
          <div className="aura-level" />
        </div>
      </div>

      {/* Top bar */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-xl items-start gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {live ? (
          <div className="call-topbar pointer-events-auto grid w-full grid-cols-[1fr_auto_1fr] items-start gap-2">
            <span
              className="call-pill inline-flex min-h-9 items-center gap-1.5 justify-self-start rounded-full px-3 text-xs font-semibold"
              aria-label={`${t(lang, "callLanguage")}: ${LANGUAGES.find((l) => l.code === lang)?.native ?? ""}`}
            >
              <GlobeIcon className="h-3.5 w-3.5" />
              <span className="call-lang-name" lang={lang.slice(0, 2)}>{LANGUAGES.find((l) => l.code === lang)?.native}</span>
            </span>
            <div className="flex flex-col items-center text-center">
              <span className="text-lg font-extrabold tracking-tight [text-shadow:0_1px_8px_rgb(0_0_0/0.55)]">{teacher.name}</span>
              {/* AI disclosure, always visible during a call. */}
              <span className="rounded bg-highlight px-1.5 text-[0.7rem] font-extrabold text-[#1b2433]">{disclosure}</span>
              <span className="call-pill mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums text-white">
                {st !== "connecting" && <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" aria-hidden />}
                {st === "connecting" ? <span className="ring-pulse">{t(lang, "ringing")}</span> : <CallTimer since={call.startedAt} />}
                {demo && <span className="call-demo-badge ml-1 rounded bg-white/20 px-1 text-[0.65rem] uppercase">{t(lang, "demoMode")}</span>}
              </span>
              <SimliMeter lang={lang} live={live} />
            </div>
            <div className="flex items-start gap-1.5 justify-self-end">
              <button
                type="button"
                onClick={toggleLowData}
                aria-pressed={lowData}
                aria-keyshortcuts={CALL_KEYS.voiceOnly}
                title={t(lang, "voiceOnlyHint")}
                className={`press inline-flex h-11 items-center whitespace-nowrap rounded-full border px-3 text-xs font-bold ${lowData ? "border-transparent bg-white text-[#1b2433]" : "call-pill text-white/80"}`}
              >
                {t(lang, "voiceOnly")}
              </button>
              <button
                type="button"
                onClick={toggleCaptions}
                aria-pressed={!captionsOff}
                aria-label={t(lang, "captions")}
                aria-keyshortcuts={CALL_KEYS.captions}
                className={`press inline-flex h-11 w-11 items-center justify-center rounded-full border ${captionsOff ? "call-pill text-white/70" : "border-transparent bg-white text-[#1b2433]"}`}
              >
                <CaptionsIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex w-full items-center justify-between gap-2">
            <span className="call-pill inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-bold">
              <span className="h-2 w-2 rounded-full bg-[#4ade80]" aria-hidden />
              {teacher.name}
              <span className="rounded bg-highlight px-1.5 text-[0.65rem] font-extrabold text-[#1b2433]">{disclosure}</span>
              {demo && <span className="call-demo-badge rounded bg-white/20 px-1 text-[0.65rem] uppercase">{t(lang, "demoMode")}</span>}
            </span>
            <ModeSwitch lang={lang} mode="voice" onMode={onMode} tone="dark" />
          </div>
        )}
      </div>

      <div className="pointer-events-none flex-1" />

      {live && <SelfView on={camOn} name={name} onFailed={() => (setCamOn(false), setAnnounce(t(lang, "cameraBlocked")), setCamBlocked(true))} />}
      {live && camBlocked && (
        <p role="status" className="call-pill absolute right-4 top-[calc(max(0.75rem,env(safe-area-inset-top))+15rem)] z-20 max-w-[12rem] rounded-2xl px-3 py-2 text-xs font-semibold">
          {t(lang, "cameraBlocked")}
        </p>
      )}

      {/* Centre states: muted, fatal error */}
      {live && st === "paused" && !fatal && (
        <div className="fade-up absolute inset-x-0 top-[38%] z-10 flex justify-center px-6">
          <div className="call-pill flex flex-col items-center rounded-3xl px-6 py-4 text-center">
            <MicOffIcon className="h-8 w-8" />
            <p className="mt-2 font-bold">{t(lang, "vsPaused")}</p>
            <p className="text-sm text-white/80">{t(lang, "vsPausedHint")}</p>
          </div>
        </div>
      )}
      {fatal && (
        <div className="fade-up absolute inset-x-0 top-[30%] z-20 flex justify-center px-5">
          <div role="alert" className="w-full max-w-sm rounded-3xl bg-card p-5 text-fg shadow-[var(--shadow-lg)]">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
              <MicOffIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-lg font-extrabold">{t(lang, "vsErrorTitle")}</h2>
            <p className="mt-1 text-sm text-muted">{errMsg}</p>
            {micProblem && <p className="mt-2 rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">{t(lang, "micFixSteps")}</p>}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={call.end} className="press min-h-12 flex-1 rounded-2xl border border-border font-semibold">
                {t(lang, "endCallLabel")}
              </button>
              <button type="button" onClick={call.retry} className="press min-h-12 flex-1 rounded-2xl bg-accent-strong font-bold text-on-accent">
                {t(lang, "tryAgain")}
              </button>
            </div>
            {/* Never strand a student: the same doubt works by typing. */}
            <a href="/chat" className="press mt-2 flex min-h-12 items-center justify-center gap-2 rounded-2xl font-bold text-accent">
              {t(lang, "typeInstead")}
            </a>
          </div>
        </div>
      )}

      {/* Bottom */}
      <div className="relative z-10 mx-auto w-full max-w-md px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {!live && summary ? (
          <div className="fade-up rounded-[28px] bg-card p-5 text-fg shadow-[var(--shadow-lg)]" role="status">
            <div className="flex items-center gap-3">
              <TeacherFace t={teacher} alt="" className="h-11 w-11 rounded-full object-cover object-[50%_28%]" />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-extrabold leading-tight">{t(lang, "summaryTitle")}</h2>
                {title && <p className="truncate text-sm text-muted">{title}</p>}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-surface-2 py-3">
                <div className="text-2xl font-extrabold tabular-nums">{fmtDuration(summary.ms)}</div>
                <div className="text-xs font-semibold text-muted">⏱</div>
              </div>
              <div className="rounded-2xl bg-surface-2 py-3">
                <div className="text-2xl font-extrabold tabular-nums">{summary.exchanges}</div>
                <div className="text-xs font-semibold text-muted">{t(lang, "summaryExchanges")}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => (onDismissSummary?.(), begin())} className="press inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-border font-semibold">
                <PhoneIcon className="h-4 w-4" /> {t(lang, "callAgain")}
              </button>
              <button type="button" data-autofocus onClick={() => onMode("text")} className="press inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent-strong font-bold text-on-accent">
                <ChatIcon className="h-4 w-4" /> {t(lang, "viewInChats")}
              </button>
            </div>
          </div>
        ) : !live ? (
          <div className="fade-up text-center">
            <p className="truncate text-sm font-semibold text-white/80">{title ? t(lang, "liveIn", { t: title }) : t(lang, "greeting", { n: name ? `, ${name}` : "" })}</p>
            <h1 className="mt-1 text-[1.75rem] font-extrabold leading-tight tracking-tight">{t(lang, "callTitle")}</h1>
            <p className="call-intro-body mx-auto mt-2 max-w-sm text-[0.95rem] leading-relaxed text-white/85">{t(lang, "callBody")}</p>
            <ul className="call-perks mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold">
              {(["callPerk1", "callPerk2", "callPerk3"] as DictKey[]).map((k) => (
                <li key={k} className="call-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1.5">
                  <SparkleIcon className="h-3.5 w-3.5 text-[#f5c542]" />
                  {t(lang, k)}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-center">
              <LanguageChip tone="dark" />
            </div>
            <button
              type="button"
              onClick={begin}
              autoFocus
              aria-keyshortcuts="Enter"
              className="cta-glow press mt-4 inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#1f4fb8] px-6 text-[1.05rem] font-extrabold text-white"
            >
              <PhoneIcon className="h-5 w-5" />
              {t(lang, "startCall")}
            </button>
          </div>
        ) : (
          <>
            <div className="call-caption flex min-h-[8.5rem] flex-col items-center justify-end gap-2 text-center">
              {!captionsOff && heard && (st === "transcribing" || st === "thinking" || st === "speaking") && (
                <div className="flex max-w-sm flex-col items-center gap-1">
                  {heardOther && <span className="translated-chip">{t(lang, "translated")}</span>}
                  <p className="line-clamp-3 text-base font-medium text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">
                    <span className="font-bold">{t(lang, "youSaid")}:</span> {heard}
                  </p>
                  {heardOther && <p className="text-xs text-white/80 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)]">{t(lang, "heardOther")}</p>}
                </div>
              )}
              {!captionsOff && speaking && caption && (
                <p className="line-clamp-4 max-w-sm text-[1.15rem] font-semibold leading-snug text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.75)]">{caption}</p>
              )}
              {speaking && call.grounding && <SourceLine g={call.grounding} teacherName={teacher.name} builtin={teacher.builtin} dark />}
              {speaking && call.latencyMs !== null && (
                <p className="text-xs font-semibold text-white/70 tabular-nums" title="From the moment you stopped speaking to the first sound of the reply">
                  Replied in {(call.latencyMs / 1000).toFixed(1)} s
                </p>
              )}
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                <div className="inline-flex min-h-8 items-center gap-2.5 text-[0.95rem] font-semibold" aria-live="polite" aria-atomic="true">
                  <span className="status-dot" aria-hidden />
                  <span className={st === "thinking" || st === "transcribing" || st === "connecting" ? "shimmer-text" : "text-white/95"}>{label}</span>
                </div>
                {st === "hearing" && longTurn && (
                  <button type="button" onClick={call.sendNow} className="fade-up call-pill press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold">
                    {t(lang, "sendNow")}
                  </button>
                )}
                {speaking && (
                  <button type="button" onClick={call.interrupt} aria-keyshortcuts={CALL_KEYS.interrupt} className="fade-up call-pill press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold">
                    <HandIcon className="h-4 w-4" />
                    {t(lang, "interrupt")}
                  </button>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between px-1">
              {[
                { key: "mute", label: call.muted ? t(lang, "unmute") : t(lang, "mute"), Icon: call.muted ? MicOffIcon : MicIcon, onClick: call.toggleMute, pressed: call.muted, keys: CALL_KEYS.mute },
                { key: "camera", label: t(lang, "camera"), describedBy: "self-view-note", Icon: CameraIcon, onClick: () => (setCamBlocked(false), setCamOn((o) => !o)), pressed: camOn },
                { key: "type", label: t(lang, "keyboard"), aria: t(lang, "keyboardLabel"), Icon: KeyboardIcon, onClick: () => setTyping(true), keys: CALL_KEYS.type, ref: typeBtnRef },
                { key: "chat", label: t(lang, "openChat"), aria: t(lang, "openChatLabel"), Icon: ChatIcon, onClick: () => onMode("text") },
                { key: "end", label: t(lang, "endCall"), aria: t(lang, "endCallLabel"), Icon: PhoneEndIcon, onClick: call.end, end: true },
              ].map((b) => (
                <div key={b.key} className="flex flex-col items-center gap-1.5">
                  <button type="button" ref={"ref" in b ? b.ref : undefined} onClick={b.onClick} aria-label={b.aria ?? b.label} aria-pressed={b.pressed} aria-keyshortcuts={b.keys} aria-describedby={"describedBy" in b ? b.describedBy : undefined} className={`call-btn ${b.end ? "end" : ""}`}>
                    <b.Icon className={b.end ? "h-7 w-7" : "h-6 w-6"} />
                  </button>
                  <span className="call-label" aria-hidden>
                    {b.label}
                  </span>
                </div>
              ))}
            </div>
            <button type="button" ref={keysBtnRef} onClick={() => setKeysOpen((o) => !o)} aria-expanded={keysOpen} aria-keyshortcuts={CALL_KEYS.help} className="call-keys-hint press mx-auto mt-3 rounded-full px-3 py-1 text-xs font-semibold text-white/70">
              {tk(lang, "shortcutsHint")}
            </button>
          </>
        )}
      </div>

      {live && keysOpen && (
        <div role="dialog" aria-label={tk(lang, "shortcuts")} className="fade-up absolute inset-x-0 top-[22%] z-30 flex justify-center px-5">
          <div className="w-full max-w-sm rounded-3xl bg-card p-5 text-fg shadow-[var(--shadow-lg)]">
            <h2 className="text-lg font-extrabold">{tk(lang, "shortcuts")}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
              {(
                [
                  [[tk(lang, "space"), tk(lang, "esc")], "interrupt"],
                  [[tk(lang, "space"), "M"], "mute"],
                  [["T"], "type"],
                  [["C"], "captions"],
                  [["V"], "voiceOnly"],
                  [["?"], "help"],
                ] as const
              ).map(([keys, what]) => (
                <div key={what} className="contents">
                  <dt className="flex items-center gap-1">
                    {keys.map((k, i) => (
                      <span key={k} className="contents">
                        {i > 0 && <span className="text-xs text-muted">{tk(lang, "or")}</span>}
                        <kbd className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold">{k}</kbd>
                      </span>
                    ))}
                  </dt>
                  <dd>{tk(lang, what)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted">{tk(lang, "endCall")}</p>
            <button type="button" autoFocus onClick={closeKeys} className="press mt-4 min-h-11 w-full rounded-2xl border border-border font-semibold">
              {tk(lang, "close")}
            </button>
          </div>
        </div>
      )}
      <p id="self-view-note" className="sr-only">
        {t(lang, "selfViewNote")}
      </p>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Desktop: the conversation so far, with formulas and notes, beside the portrait. */}
      {live && (
        <aside className="call-panel" aria-label={t(lang, "transcriptTitle")}>
          <h2 className="px-5 pb-3 pt-5 text-lg font-extrabold tracking-tight">{t(lang, "transcriptTitle")}</h2>
          <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-5">
            {turns.length === 0 && st !== "hearing" && st !== "transcribing" && <p className="text-sm text-white/70">{t(lang, "transcriptEmpty")}</p>}
            {turns.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="ml-8 flex flex-col items-end">
                  {m.heardOther && <span className="translated-chip mb-1">{t(lang, "translated")}</span>}
                  <div className={`w-full rounded-2xl rounded-br-md px-3.5 py-2.5 text-[0.95rem] ${m.heardOther ? "border border-dashed border-white/50 bg-white/5" : "bg-white/15"}`}>{m.content}</div>
                  {m.heardOther && <p className="mt-1 text-right text-xs text-white/75">{t(lang, "heardOther")}</p>}
                </div>
              ) : (
                <div key={m.id} className="mr-4 rounded-2xl rounded-bl-md bg-black/30 px-3.5 py-2.5 text-[0.95rem]">
                  <Markdown text={m.content} />
                </div>
              ),
            )}
            {(st === "hearing" || st === "transcribing") && (
              <div className="ml-8 rounded-2xl rounded-br-md border border-dashed border-white/35 px-3.5 py-2.5 text-[0.95rem] text-white/80" aria-hidden>
                <span className="shimmer-text">{label}</span>
              </div>
            )}
          </div>
        </aside>
      )}

      <Primer
        lang={lang}
        open={primer}
        onClose={() => setPrimer(false)}
        onStart={() => {
          writeFlag("primerSeen", 1);
          setPrimer(false);
          getSimliLink()?.unlockAudio();
          call.start();
        }}
      />
      <TypeSheet lang={lang} open={typing} onClose={closeTyping} onSend={call.sendText} />
    </div>
  );
}
