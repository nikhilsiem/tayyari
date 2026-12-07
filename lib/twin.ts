// Teacher twins (docs/TWIN_PLAN.md): the shared vocabulary of knowledge cards and the setup interview.
// Plain data, used by the browser and the server.

/** What a card holds. style and boundary cards are always in the prompt; the rest are searched per question. */
export const CARD_KINDS = ["method", "mistake", "example", "fact", "opinion", "qa", "style", "boundary"] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const CARD_KIND_LABEL: Record<CardKind, string> = {
  method: "How I explain it",
  mistake: "Common mistake",
  example: "My example",
  fact: "Fact or formula",
  opinion: "My advice",
  qa: "Question and answer",
  style: "How I talk",
  boundary: "My rule",
};

/** Where a card came from. Corrections and the teacher's own replies outrank everything else. */
export const CARD_SOURCES = ["interview", "notes", "correction", "reply", "approved", "manual"] as const;
export type CardSource = (typeof CARD_SOURCES)[number];

export const CARD_SOURCE_LABEL: Record<CardSource, string> = {
  interview: "From your interview",
  notes: "From your notes",
  correction: "Your correction",
  reply: "Your reply to a student",
  approved: "An answer you approved",
  manual: "Added by you",
};

export interface KnowledgeCard {
  id: string;
  kind: CardKind;
  /** Short topic name; cards with the same topic are linked ("Projectile motion"). Empty for style and rule cards. */
  topic: string;
  /** For qa, correction and reply cards: the student's question. */
  question: string;
  body: string;
  source: CardSource;
  /** The teacher has seen this card as it is. Cards the AI wrote from notes or an interview start unchecked: they count
   *  less and are never quoted as the teacher's own words until the teacher confirms them. */
  checked: boolean;
  /** Set by the background check (lib/server/twin-review.ts); the teacher decides, nothing is changed for them. */
  flag: CardFlag | null;
  /** Exam session (e.g. 2027) this card was written for, for things that change every year (pattern, syllabus,
   *  cut-offs). 0 = true every year. */
  validFor: number;
  /** How often an answer that used this card was corrected by the teacher or reported by a student. */
  misses: number;
  createdAt: string;
  updatedAt: string;
}

export interface CardFlag {
  /** wrong: disagrees with the standard textbook; conflict: disagrees with another of the teacher's cards. */
  kind: "wrong" | "conflict";
  /** Why, in one or two sentences, for the teacher. */
  note: string;
  /** For a conflict: the other card. */
  withId?: string;
}

export type CardInput = Pick<KnowledgeCard, "kind" | "topic" | "body"> & Partial<Pick<KnowledgeCard, "question" | "source" | "checked" | "validFor">>;

export const CARD_LIMITS = { topic: 80, question: 600, body: 1500, perTeacher: 1500 } as const;

export const isCardKind = (v: unknown): v is CardKind => typeof v === "string" && (CARD_KINDS as readonly string[]).includes(v);
export const isCardSource = (v: unknown): v is CardSource => typeof v === "string" && (CARD_SOURCES as readonly string[]).includes(v);

/** Clean one card from untrusted input, or null. */
export function cleanCard(v: unknown, source?: CardSource): CardInput | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!isCardKind(o.kind)) return null;
  const body = typeof o.body === "string" ? o.body.trim().slice(0, CARD_LIMITS.body) : "";
  if (body.length < 3) return null;
  return {
    kind: o.kind,
    topic: typeof o.topic === "string" ? o.topic.replace(/\s+/g, " ").trim().slice(0, CARD_LIMITS.topic) : "",
    question: typeof o.question === "string" ? o.question.trim().slice(0, CARD_LIMITS.question) : "",
    body,
    source: source ?? (isCardSource(o.source) ? o.source : "manual"),
    ...(typeof o.checked === "boolean" ? { checked: o.checked } : {}),
    ...(Number.isInteger(o.validFor) && (o.validFor as number) >= 0 && (o.validFor as number) < 3000 ? { validFor: o.validFor as number } : {}),
  };
}

/* ------------------------------------------------------------------------------------------ *
 * Checking the AI's knowledge (docs/TWIN_PLAN.md, "knowledge that can be wrong").
 * ------------------------------------------------------------------------------------------ */

/** Sources the teacher wrote or approved themselves: their cards start checked. */
export const TEACHER_WRITTEN: ReadonlySet<CardSource> = new Set(["manual", "reply", "correction", "approved"]);

/** The exam session a date belongs to: Indian sessions run April to March, named by the year of the exam (Dec 2026 -> 2027). */
export const examSession = (d = new Date()): number => (d.getMonth() >= 3 ? d.getFullYear() + 1 : d.getFullYear());

/** Things that change from year to year: such a card is dated to the current session and asked about again next year. */
const TIMELY = /\b(exam pattern|paper pattern|pattern of the (exam|paper)|syllabus|cut[- ]?offs?|marking scheme|negative marking|weightage|exam dates?|registration|last date|number of (questions|attempts)|attempts? allowed|NTA|deleted from|removed from|percentile|counselling|eligibility)\b/i;
export const isTimely = (c: Pick<CardInput, "kind" | "topic" | "body">): boolean => c.kind !== "style" && c.kind !== "boundary" && TIMELY.test(`${c.topic} ${c.body}`);

export type ReviewReason = "wrong" | "conflict" | "weak" | "stale" | "unchecked";

export const REVIEW_LABEL: Record<ReviewReason, string> = {
  wrong: "May be wrong",
  conflict: "Disagrees with another card",
  weak: "Led to a wrong answer",
  stale: "Still true this year?",
  unchecked: "Not checked yet",
};

export interface ReviewItem {
  card: KnowledgeCard;
  reason: ReviewReason;
  /** For a conflict: the other card, if it still exists. */
  other?: KnowledgeCard;
}

const RANK: Record<ReviewReason, number> = { wrong: 0, conflict: 1, weak: 2, stale: 3, unchecked: 4 };

/** A card is out of date when it was written for an earlier exam session. */
export const isStale = (c: Pick<KnowledgeCard, "validFor">, session = examSession()): boolean => c.validFor > 0 && c.validFor < session;

/** What the teacher should look at, most urgent first: flags, then cards behind corrected or reported answers (most
 *  misses first), then out-of-date ones, then the AI's unchecked summaries (newest first). One reason per card. */
export function reviewList(cards: KnowledgeCard[], session = examSession()): ReviewItem[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const out: ReviewItem[] = [];
  for (const card of cards) {
    const other = card.flag?.kind === "conflict" && card.flag.withId ? byId.get(card.flag.withId) : undefined;
    // A conflict whose other card is gone is settled.
    const flag = card.flag?.kind === "conflict" && !other ? null : card.flag;
    const reason: ReviewReason | null = flag ? flag.kind : card.misses > 0 ? "weak" : isStale(card, session) ? "stale" : !card.checked ? "unchecked" : null;
    if (!reason) continue;
    out.push({ card, reason, ...(other ? { other } : {}) });
  }
  return out.sort((a, b) => RANK[a.reason] - RANK[b.reason] || b.card.misses - a.card.misses || (a.card.createdAt < b.card.createdAt ? 1 : -1));
}

/* ------------------------------------------------------------------------------------------ *
 * The setup interview: about ten questions, answered by voice or typing. Each answer becomes cards.
 * ------------------------------------------------------------------------------------------ */

export interface InterviewQuestion {
  id: string;
  /** Shown and read to the teacher. {subject} is replaced with their main subject. */
  ask: string;
  /** A hint under the question. */
  hint: string;
  /** The kinds of card this answer usually gives (a hint for the extractor). */
  yields: CardKind[];
}

export const INTERVIEW: InterviewQuestion[] = [
  {
    id: "intro",
    ask: "Introduce yourself the way you would on the first day of class.",
    hint: "Your name, what you teach, for which exams, and how long you have been teaching.",
    yields: ["style", "fact"],
  },
  {
    id: "talk",
    ask: "How do you talk to your students? Which words and phrases do you use all the time?",
    hint: "Hindi, English or a mix? Do you say 'beta', 'samjhe?', 'chalo'? How do you start and end an explanation?",
    yields: ["style"],
  },
  {
    id: "hard-topic",
    ask: "Pick a {subject} topic students find hard. Explain it exactly the way you would in class.",
    hint: "Speak as if a student is in front of you. Name the topic first.",
    yields: ["method", "example"],
  },
  {
    id: "mistake",
    ask: "What mistakes do students make again and again in {subject}? How do you fix each one?",
    hint: "Name the topic for each mistake.",
    yields: ["mistake"],
  },
  {
    id: "example",
    ask: "Which real-life examples or tricks do you use that students remember for years?",
    hint: "Cricket, kitchen, traffic, a mnemonic... and which topic each one is for.",
    yields: ["example"],
  },
  {
    id: "second-topic",
    ask: "Explain one more topic your way: one that comes in the exam every year.",
    hint: "Name the topic, then teach it.",
    yields: ["method", "fact"],
  },
  {
    id: "exam",
    ask: "What is your advice for the exam: how to study, revise, attempt the paper?",
    hint: "Time management, which books, how many mock tests, what to skip.",
    yields: ["opinion"],
  },
  {
    id: "stuck",
    ask: "A student says 'I don't understand anything, I want to give up.' What do you tell them?",
    hint: "The words you would really use.",
    yields: ["opinion", "style"],
  },
  {
    id: "rules",
    ask: "What should your AI never do, and which questions should it send to you instead of answering?",
    hint: "For example: don't solve homework fully, send career or fee questions to me, don't discuss other coaching.",
    yields: ["boundary"],
  },
  {
    id: "anything",
    ask: "Anything else your students should know about you or your way of teaching?",
    hint: "Optional. Your class rules, your favourite book, what makes you proud.",
    yields: ["opinion", "fact", "style"],
  },
];

export const interviewAsk = (q: InterviewQuestion, subject: string) => q.ask.replace("{subject}", subject);
