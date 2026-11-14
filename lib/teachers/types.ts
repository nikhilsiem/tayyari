// Teacher: who answers. Vigya is the built-in first Teacher; others join through the portal (docs: CONTEXT.md).
export type TeacherStatus = "draft" | "submitted" | "live" | "suspended";

export interface Teacher {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  subjects: string[];
  /** Free-text teaching style the teacher wrote (tone, habits); added to the system prompt. */
  style: string;
  status: TeacherStatus;
  /** Gnani Timbre v3.0 voice name (lib/teachers/voices.ts); every v3.0 voice speaks all the languages. */
  voice: string;
  /** Follows the voice: used so the teacher speaks about themselves in the right form. */
  gender: "female" | "male";
  /** A photo was uploaded (served at /api/teachers/<id>/photo). Vigya uses her built-in portrait. */
  hasPhoto: boolean;
  /** Vigya: knowledge comes from the shipped curriculum index, not from uploaded notes. */
  builtIn: boolean;
}

export const VIGYA_ID = "vigya";
export const STATUSES: readonly TeacherStatus[] = ["draft", "submitted", "live", "suspended"];

export interface KnowledgeSnippet {
  id: string;
  kind: "concept" | "question" | "note";
  title: string;
  text: string;
  score?: number;
}
