"use client";
// Home: greeting, one teacher card with the primary action (call) and two secondary ones (photo, type), then
// continue card, quick starts, practice streak and recent chats. See docs/UI-UX-RESEARCH.md, item 8.
import Link from "next/link";
import { useTeacher } from "@/lib/ui/teacher";
import { useConversations } from "@/lib/ui/history";
import { starters, t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { useProgress } from "@/lib/ui/progress";
import AppShell from "./AppShell";
import { ChatRow } from "./ChatsScreen";
import ExamPicker from "./ExamPicker";
import HomeworkCard from "./HomeworkCard";
import KeysBanner from "./KeysBanner";
import LanguageChip from "./LanguageChip";
import TeacherReplies from "./TeacherReplies";
import { CameraIcon, ChevronRightIcon, FlameIcon, KeyboardIcon, PhoneIcon, SparkleIcon } from "./icons";
import TeacherFace from "./TeacherFace";

// Subject colours from the notebook palette (ink blue, violet ink, marigold, leaf green).
const DOT = { physics: "#1f4fb8", chemistry: "#7a3db8", maths: "#d39e00", biology: "#1e7a3e" } as const;

export default function HomeScreen() {
  const { lang, exam, profile, setExam } = usePrefs();
  const { list } = useConversations();
  const prog = useProgress();
  const [latest, ...rest] = list;
  const name = profile?.name;
  const { teacher } = useTeacher();
  const face = teacher.builtin ? "/avatar/vigya-face.jpg" : teacher.portrait || undefined;

  return (
    <AppShell>
      <div className="scroll-area absolute inset-0">
        <main className="page-col page-wide px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))] md:pt-8">
          <p className="mb-2 flex items-center gap-2 text-[0.95rem] font-extrabold tracking-tight md:hidden">
            <img src="/icons/icon.svg" alt="" width={22} height={22} className="h-[22px] w-[22px] rounded-md" />
            Brightor
          </p>
          <div className="home-grid">
          <div className="home-main">
          {/* Greeting: plain text on paper, language within thumb reach */}
          <header className="fade-up flex items-start gap-3">
            <h1 className="min-w-0 flex-1 text-[1.35rem] font-extrabold leading-tight min-[400px]:text-[1.5rem]">{t(lang, "greeting", { n: name ? `, ${name}` : "" })}</h1>
            <LanguageChip />
          </header>

          <KeysBanner />
          <div className="mt-3">
            <TeacherReplies lang={lang} teacherId={teacher.id} teacherName={teacher.name} teacher={teacher} enabled={!teacher.builtin && !teacher.house} />
          </div>

          {/* One primary action: call your teacher. Photo and typing sit right under it (PW-style three input modes). */}
          <section className="fade-up card mt-4 overflow-hidden p-4" aria-label={teacher.name}>
            <div className="flex items-center gap-4">
              <span className="relative shrink-0">
                <TeacherFace t={teacher} src={face} size={88} className="h-[88px] w-[88px] rounded-full object-cover object-[50%_30%] ring-2 ring-border md:h-[112px] md:w-[112px]" />
                <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-[3px] border-card bg-success" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className="truncate text-[1.2rem] font-extrabold leading-tight">{teacher.name}</span>
                  <span className="shrink-0 rounded-full bg-highlight px-2 py-0.5 text-[0.7rem] font-extrabold text-[#1b2433]">AI</span>
                </p>
                <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted">{teacher.builtin ? t(lang, "tagline") : teacher.tagline || t(lang, "tagline")}</p>
                {/* A batch tutor's students stay with their tutor (docs/PILOT.md: Vigya is not part of the tutor pilot). */}
                {!teacher.batchOnly && (
                  <Link href="/teachers" className="mt-1 inline-flex min-h-10 items-center gap-0.5 text-sm font-bold text-accent underline-offset-4 hover:underline">
                    Change teacher <ChevronRightIcon className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
            <Link
              href="/live"
              className="cta-glow press mt-4 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-[var(--radius)] bg-accent-strong px-4 text-[1.05rem] font-extrabold text-on-accent"
            >
              <PhoneIcon className="h-5 w-5" />
              {t(lang, "callTitle")}
            </Link>
            <p className="mt-1.5 text-center text-xs text-muted">{t(lang, "talkSub")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/chat?photo=1" className="press flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-border-strong/50 bg-card px-2 text-sm font-bold whitespace-nowrap hover:border-accent">
                <CameraIcon className="h-5 w-5 text-accent" />
                {t(lang, "photoAsk")}
              </Link>
              <Link href="/chat" className="press flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-border-strong/50 bg-card px-2 text-sm font-bold whitespace-nowrap hover:border-accent">
                <KeyboardIcon className="h-5 w-5 text-accent" />
                {t(lang, "typeAsk")}
              </Link>
            </div>
          </section>

          <HomeworkCard teacherId={teacher.id} teacherName={teacher.name} />

          {/* Continue */}
          {latest && (
            <section className="mt-6">
              <h2 className="mb-2 text-[0.95rem] font-bold">{t(lang, "continueTitle")}</h2>
              <div className="card p-1.5">
                <ChatRow c={latest} lang={lang} />
              </div>
            </section>
          )}

          </div>
          <div className="home-side">
          {/* Quick start */}
          <section className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="flex-1 text-[0.95rem] font-bold">{t(lang, "quickStart")}</h2>
            </div>
            <ExamPicker lang={lang} exam={exam} onExam={setExam} />
            <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 xl:grid-cols-1">
              {starters(lang, exam).map((s) => (
                <Link
                  key={s.q}
                  href={`/chat?send=1&q=${encodeURIComponent(s.q)}`}
                  className="press flex w-56 shrink-0 flex-col gap-1 rounded-2xl md:w-auto border border-border bg-card p-3 text-sm shadow-[var(--shadow-sm)] hover:border-accent"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: DOT[s.subject] }} aria-hidden />
                    {t(lang, s.subject)}
                  </span>
                  <span className="line-clamp-2">{s.q}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Practice */}
          <Link href="/practice" className="press card mt-6 flex items-center gap-3 p-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong">
              <FlameIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">{prog.streak > 0 ? t(lang, "streakDays", { n: prog.streak }) : t(lang, "practice")}</span>
              <span className="block text-sm text-muted">{prog.today > 0 ? t(lang, "practiceToday", { n: prog.today }) : t(lang, "practiceStart")}</span>
            </span>
            <ChevronRightIcon className="h-5 w-5 text-muted" />
          </Link>

          {/* For teachers */}
          <Link href="/for-teachers" className="press card mt-4 flex items-center gap-3 p-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius)] bg-highlight-soft text-fg">
              <SparkleIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">Are you a teacher?</span>
              <span className="block text-sm text-muted">Create your own AI teacher with your face, voice and notes. Your students can study with you anytime.</span>
            </span>
            <ChevronRightIcon className="h-5 w-5 text-muted" />
          </Link>

          {/* Recent */}
          {rest.length > 0 && (
            <section className="mt-6">
              <div className="mb-1 flex items-center">
                <h2 className="flex-1 text-[0.95rem] font-bold">{t(lang, "recentChats")}</h2>
                <Link href="/chats" className="inline-flex min-h-11 items-center gap-0.5 text-sm font-bold text-accent">
                  {t(lang, "seeAll")} <ChevronRightIcon className="h-4 w-4" />
                </Link>
              </div>
              <div className="card p-1.5">
                {rest.slice(0, 4).map((c) => (
                  <ChatRow key={c.id} c={c} lang={lang} />
                ))}
              </div>
            </section>
          )}
          </div>
          </div>
        </main>
      </div>
    </AppShell>
  );
}
