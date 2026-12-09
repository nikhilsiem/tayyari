"use client";
// The student's own camera in a corner tile during a call, like a phone video call. It is a mirror only: the stream
// stays on this device (never sent, never recorded), and it is off until the student turns it on.
import { useEffect, useRef, useState } from "react";
import { CameraIcon } from "./icons";

// The tile only shows; the Camera button in the call's controls is the one control (one tab stop). If the camera is
// blocked or missing, onFailed turns it back off and the call shows a short line.
export default function SelfView({ on, name, onFailed }: { on: boolean; name?: string; onFailed: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let gone = false;
    setFailed(false);
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user", width: { ideal: 360 }, height: { ideal: 480 } }, audio: false })
      .then((s) => {
        if (gone) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => (setFailed(true), onFailed()));
    return () => {
      gone = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);
  const showVideo = on && !failed;
  return (
    <div className="self-view" aria-hidden>
      {showVideo ? (
        <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/80">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-lg font-extrabold">{(name || "You").slice(0, 1).toUpperCase()}</span>
          <CameraIcon className="h-4 w-4" />
        </span>
      )}
    </div>
  );
}
