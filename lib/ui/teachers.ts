"use client";
// The teachers a student can pick (GET /api/teachers) and the one they chose (a per-device preference).
import { useEffect, useState } from "react";
import { VIGYA } from "@/lib/persona";
import { usePrefs } from "./prefs";

export interface TeacherCard {
  id: string;
  name: string;
  tagline: string;
  subjects: string[];
  gender: "female" | "male";
  photo: string | null;
  builtIn: boolean;
}

const VIGYA_CARD: TeacherCard = { id: "vigya", name: VIGYA.name, tagline: VIGYA.tagline, subjects: VIGYA.subjects, gender: "female", photo: "/avatar/vigya-face.jpg", builtIn: true };
let cache: TeacherCard[] | null = null;

export function useTeachers(): { teachers: TeacherCard[]; current: TeacherCard; setTeacher: (id: string) => void } {
  const { teacher, setTeacher } = usePrefs();
  const [teachers, setTeachers] = useState<TeacherCard[]>(cache ?? [VIGYA_CARD]);
  useEffect(() => {
    if (cache) return;
    fetch("/api/teachers")
      .then((r) => r.json())
      .then((d: { teachers?: TeacherCard[] }) => {
        if (d.teachers?.length) {
          cache = d.teachers;
          setTeachers(d.teachers);
        }
      })
      .catch(() => undefined);
  }, []);
  const current = teachers.find((t) => t.id === teacher) ?? teachers[0] ?? VIGYA_CARD;
  return { teachers, current, setTeacher };
}
