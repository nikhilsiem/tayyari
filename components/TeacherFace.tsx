"use client";
// A teacher's round picture: their photo, or their initial when they have not added one.
import type { TeacherCard } from "@/lib/ui/teachers";

export default function TeacherFace({ teacher, size, className = "" }: { teacher: Pick<TeacherCard, "name" | "photo">; size: number; className?: string }) {
  if (teacher.photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={teacher.photo} alt="" width={size} height={size} className={className} />;
  return (
    <span aria-hidden className={`inline-flex items-center justify-center bg-accent-soft font-extrabold text-accent-strong ${className}`} style={{ width: size, height: size, fontSize: size * 0.45 }}>
      {teacher.name.slice(0, 1)}
    </span>
  );
}
