"use client";
// The hosted (Simli) avatar: a <video> bound to the SDK's stream plus the <audio> element Simli's own voice
// plays from. It renders over the canvas avatar and fades in only once the first video frame is live, so the
// student sees the canvas avatar (with the photo as poster) while connecting, between turns after an idle
// disconnect, and whenever Simli is unavailable. Connection lifecycle lives in lib/client/simli.ts.
import { useEffect, useRef, useState, type RefObject } from "react";
import { captureFrame, useAvatarFrame } from "@/lib/client/avatar-frame";
import { getSimliLink } from "@/lib/client/simli";
import type { LanguageCode } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import { useSimliSnapshot } from "@/lib/ui/use-simli";

export default function SimliAvatar({
  live,
  userLevelRef,
  levelRef,
  poster,
  className,
}: {
  /** A call is active: connect, and keep the connection only while there is speech. */
  live: boolean;
  userLevelRef: RefObject<number>;
  /** Vigya's mouth level: a frame is only captured for the still while she is silent. */
  levelRef?: RefObject<number>;
  poster: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const snap = useSimliSnapshot();
  const link = getSimliLink();
  const frame = useAvatarFrame();

  // First call on this deployment: keep a clean frame of the live video as the shared still picture.
  useEffect(() => {
    if (!link || !live || snap.status !== "ready" || !frame.checked || frame.src || !videoRef.current) return;
    void captureFrame(videoRef.current, () => (levelRef?.current ?? 0) < 0.04);
  }, [link, live, snap.status, frame.checked, frame.src, levelRef]);

  useEffect(() => {
    if (!link || !videoRef.current || !audioRef.current) return;
    link.attach(videoRef.current, audioRef.current);
    return () => link.detach();
  }, [link]);

  useEffect(() => {
    if (!link || !live) return;
    link.startCall();
    return () => link.endCall();
  }, [link, live]);

  // The student speaking keeps (or re-opens) the connection, so it is up when Vigya answers.
  useEffect(() => {
    if (!link || !live) return;
    const id = setInterval(() => {
      if ((userLevelRef.current ?? 0) > 0.06) link.noteUserSpeech();
    }, 150);
    return () => clearInterval(id);
  }, [link, live, userLevelRef]);

  if (!link) return null;
  const shown = live && snap.status === "ready";
  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        poster={frame.src ?? poster}
        aria-hidden
        data-simli-status={snap.status}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"} ${className ?? ""}`}
        style={{ objectPosition: "50% 50%" }}
      />
      <audio ref={audioRef} autoPlay />
    </>
  );
}

/** Subtle "N min left" line, or the friendly message when this month's minutes are used up. */
export function SimliMeter({ lang, live }: { lang: LanguageCode; live: boolean }) {
  const snap = useSimliSnapshot();
  const link = getSimliLink();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [live]);
  if (!link || !live) return null;
  if (snap.status === "capped") {
    return (
      <p role="status" className="mt-1.5 max-w-[16rem] text-center text-[0.7rem] leading-snug text-white/80 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)]">
        {t(lang, "simliCapped")}
      </p>
    );
  }
  const m = link.remainingNowMin();
  if (m === null || snap.status === "failed" || snap.status === "unavailable" || snap.status === "off") return null;
  return (
    <p className="mt-1 text-[0.65rem] tabular-nums text-white/60 [text-shadow:0_1px_6px_rgb(0_0_0/0.6)]" aria-hidden>
      {t(lang, "simliLeft", { m: m < 1 ? "<1" : Math.floor(m) })}
    </p>
  );
}
