"use client";
// Home: greeting, the two primary actions (Live call / Ask by typing), continue card, quick
// starts, practice streak and recent chats.
import Link from "next/link";
import { useTeacher } from "@/lib/ui/teacher";
import { useConversations } from "@/lib/ui/history";
import { starters, t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { useProgress } from "@/lib/ui/progress";
import AppShell from "./AppShell";
import { ChatRow } from "./ChatsScreen";
import ExamPicker from "./ExamPicker";
import KeysBanner from "./KeysBanner";
import LanguageChip from "./LanguageChip";
import { ChevronRightIcon, FlameIcon, KeyboardIcon, PhoneIcon, SparkleIcon } from "./icons";

const DOT = { physics: "#3b82f6", chemistry: "#a855f7", maths: "#ea6a33", biology: "#16a34a" } as const;

export default function HomeScreen() {
  const { lang, exam, profile, setExam } = usePrefs();
  const { list } = useConversations();
  const prog = useProgress();
  const [latest, ...rest] = list;
  const name = profile?.name;
  const { teacher } = useTeacher();
  const face = teacher.builtin ? "/avatar/vigya-face.jpg" : teacher.portrait;

  return (
    <AppShell>
      <div className="scroll-area absolute inset-0">
        <main className="page-col px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
          {/* Greeting */}
          <section className="fade-up relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#d9581f] to-[#a93305] p-5 text-white shadow-[var(--shadow)]">
            <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" aria-hidden />
            <div className="relative flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-[1.3rem] font-extrabold leading-tight tracking-tight min-[400px]:text-[1.45rem]">{t(lang, "greeting", { n: name ? `, ${name}` : "" })}</h1>
                <p className="mt-1 text-sm leading-snug text-white">{teacher.builtin ? t(lang, "tagline") : teacher.tagline || t(lang, "tagline")}</p>
                <Link href="/teachers" className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-full bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25">
                  {teacher.name} · Change teacher <ChevronRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
              <span className="relative shrink-0">
                <img src={face} alt={teacher.name} width={80} height={80} className="h-20 w-20 rounded-full object-cover object-[50%_30%] ring-4 ring-white/30" />
                <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-[3px] border-[#b94317] bg-[#4ade80]" aria-hidden />
              </span>
            </div>
          </section>

          <KeysBanner />

          {/* Primary actions */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/live" className="press relative flex min-h-36 flex-col justify-between overflow-hidden rounded-[24px] bg-[#0f3b37] p-4 text-white shadow-[var(--shadow)]">
              <img src={face} alt="" className="absolute -right-6 -top-2 h-28 w-28 rounded-full object-cover object-[50%_30%] opacity-35" aria-hidden />
              <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#45bfac] text-[#04201b]">
                <PhoneIcon className="h-5 w-5" />
              </span>
              <span className="relative">
                <span className="block text-base font-extrabold leading-tight">{t(lang, "callTitle")}</span>
                <span className="mt-1 block text-[0.8125rem] leading-snug text-white/90">{t(lang, "talkSub")}</span>
              </span>
            </Link>
            <Link href="/chat" className="press flex min-h-36 flex-col justify-between rounded-[24px] border border-border bg-card p-4 shadow-[var(--shadow-sm)]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                <KeyboardIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-base font-extrabold leading-tight">{t(lang, "typeTitle")}</span>
                <span className="mt-1 block text-[0.8125rem] leading-snug text-muted">{t(lang, "typeSub")}</span>
              </span>
            </Link>
          </div>

          {/* Continue */}
          {latest && (
            <section className="mt-6">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, "continueTitle")}</h2>
              <div className="card p-1.5">
                <ChatRow c={latest} lang={lang} />
              </div>
            </section>
          )}

          {/* Quick start */}
          <section className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="flex-1 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, "quickStart")}</h2>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ExamPicker lang={lang} exam={exam} onExam={setExam} />
              <LanguageChip />
            </div>
            <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
              {starters(lang, exam).map((s) => (
                <Link
                  key={s.q}
                  href={`/chat?send=1&q=${encodeURIComponent(s.q)}`}
                  className="press flex w-56 shrink-0 flex-col gap-1 rounded-2xl border border-border bg-card p-3 text-sm shadow-[var(--shadow-sm)] hover:border-accent"
                >
                  <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-muted">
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
          <Link href="/for-teachers" className="press mt-4 flex items-center gap-3 rounded-[24px] border border-dashed border-accent/60 bg-accent-soft/40 p-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-white">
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
                <h2 className="flex-1 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, "recentChats")}</h2>
                <Link href="/chats" className="inline-flex min-h-11 items-center gap-0.5 text-sm font-bold text-accent-2">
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
        </main>
      </div>
    </AppShell>
  );
}
