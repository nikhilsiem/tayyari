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
