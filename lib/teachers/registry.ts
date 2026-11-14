// Teacher module: one place that knows who the teachers are. Vigya is the built-in first Teacher; everyone else
// lives in the database. Callers ask for a teacher by id and never learn where it came from.
import { VIGYA } from "@/lib/persona";
import { storeEnabled, listTeachers, teacherById } from "./store";
import { VIGYA_ID, type Teacher } from "./types";
import { genderOf } from "./voices";

export function vigyaTeacher(): Teacher {
  return { id: VIGYA_ID, slug: "vigya", name: VIGYA.name, tagline: VIGYA.tagline, subjects: VIGYA.subjects, style: "", voice: VIGYA.voice.gnani.voice, gender: genderOf(VIGYA.voice.gnani.voice), hasPhoto: false, status: "live", builtIn: true };
}

export async function getTeacher(id: string | null | undefined): Promise<Teacher | null> {
  if (!id || id === VIGYA_ID) return vigyaTeacher();
  if (!storeEnabled()) return null;
  try {
    return await teacherById(id);
  } catch {
    return null;
  }
}

/** Teachers a student may pick: Vigya plus every approved (live) teacher. */
export async function liveTeachers(): Promise<Teacher[]> {
  const out = [vigyaTeacher()];
  if (storeEnabled()) {
    try {
      out.push(...(await listTeachers(true)));
    } catch {
      /* database unavailable: Vigya only */
    }
  }
  return out;
}

/** Students may talk to live teachers; a teacher may also try their own, whatever its status. */
export function canTalkTo(teacher: Teacher, asTeacherId: string | null): boolean {
  return teacher.status === "live" || teacher.id === asTeacherId;
}
