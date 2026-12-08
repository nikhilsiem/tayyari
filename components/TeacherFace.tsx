"use client";
// A teacher's face: their photo, or (photo-optional teachers, docs/PILOT.md) their initials on a coloured tile.
import { teacherInitials } from "@/lib/teachers";

type FaceTeacher = { name?: string; portrait?: string; noPortrait?: boolean };

export const hasFace = (t: FaceTeacher) => !!t.portrait && !t.noPortrait;

export default function TeacherFace({ t, alt = "", className = "", size, src }: { t: FaceTeacher; alt?: string; className?: string; size?: number; src?: string }) {
  const url = src ?? t.portrait;
  if (url && !t.noPortrait)
    return <img src={url} alt={alt} {...(size ? { width: size, height: size } : {})} className={className} />;
  // object-* classes do nothing on a div; the tile keeps the size, shape, ring and shadow of the photo it replaces.
  return (
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`${className} inline-flex select-none items-center justify-center bg-accent-strong font-extrabold text-on-accent`}
      style={{ containerType: "size" }}
    >
      <span style={{ fontSize: "min(40cqmin, 4rem)" }}>{teacherInitials(t.name ?? "")}</span>
    </span>
  );
}
