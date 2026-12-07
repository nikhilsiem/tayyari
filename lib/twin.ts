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
  createdAt: string;
  updatedAt: string;
}

export type CardInput = Pick<KnowledgeCard, "kind" | "topic" | "body"> & Partial<Pick<KnowledgeCard, "question" | "source">>;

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
  };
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
