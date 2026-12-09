"use client";
// /teach/<id>: the teacher's own page: share link, edit, delete. Needs the edit key saved on the device that created it,
// or the teacher's phone account that owns it (then the key is the word "account" and the session cookie decides).
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import HomeworkEditor from "./HomeworkEditor";
import ParentReportCard from "./ParentReportCard";
import WaitingBanner from "./WaitingBanner";
import TeacherDashboard from "./TeacherDashboard";
import TwinKnowledge from "./TwinKnowledge";
import TwinInbox from "./TwinInbox";
import TwinCheck from "./TwinCheck";
import TwinGaps from "./TwinGaps";
import TwinSettings from "./TwinSettings";
import type { TeacherPlan } from "@/lib/teachers";
import TwinAccess from "./TwinAccess";
import TwinEmbed from "./TwinEmbed";
import TeacherEditor, { type EditorInitial } from "./TeacherEditor";
import { CheckIcon, ChevronLeftIcon, CopyIcon, PhoneIcon, TrashIcon } from "./icons";
import { ACCOUNT_KEY, fetchTeacher, forgetTeacher, ownedTeachers, rememberOwned, selectTeacher } from "@/lib/ui/teacher";
import TeacherFace from "./TeacherFace";

export default function TeacherManage({ id }: { id: string }) {
  const router = useRouter();
  const created = useSearchParams().get("created") === "1";
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [t, setT] = useState<EditorInitial | null>(null);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  // "on": kept on the signed-in teacher account; "signin": not signed in as a teacher; "other": on another account.
  const [account, setAccount] = useState<"on" | "signin" | "other" | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    // A teacher made elsewhere (scripts/demo-teacher) is opened with /teach/<id>#key=<edit key>: keep it on this
    // device and drop it from the address bar. The fragment never reaches the server.
    const fromHash = /^#key=([A-Za-z0-9_-]{16,128})$/.exec(window.location.hash)?.[1];
    if (fromHash) {
      rememberOwned(id, fromHash);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    const k = ownedTeachers()[id] ?? null;
    void (async () => {
      const me = (await fetch("/api/auth/me").then((r) => r.json()).catch(() => ({}))) as { signedIn?: boolean; status?: string; account?: { role?: string } };
      const teacherAccount = !!me.signedIn && me.status === "ok" && me.account?.role === "teacher";
      if (k) {
        setKey(k);
        setT(await fetchTeacher(id, k));
        if (!teacherAccount) return setAccount("signin");
        // Keep it on the account too, so the dashboard opens on any device after signing in.
        const r = await fetch(`/api/teachers/${id}/claim`, { method: "POST", headers: { "x-edit-key": k } }).catch(() => null);
        return setAccount(r?.ok ? "on" : r?.status === 409 ? "other" : null);
      }
      const viaAccount = teacherAccount ? await fetchTeacher(id, ACCOUNT_KEY) : null;
      if (viaAccount) {
        setKey(ACCOUNT_KEY);
        setT(viaAccount);
        return setAccount("on");
      }
      setKey(null);
      setT(await fetchTeacher(id));
      setAccount(teacherAccount ? null : "signin");
    })();
  }, [id]);

  if (key === undefined) return null;
  if (!t)
    return (
      <main className="page-col px-4 py-10 text-center text-sm text-muted">
        {key ? "Loading…" : "This teacher can only be managed from the device that created it, or after signing in with the phone account it is saved to."}{" "}
        <Link href="/teachers" className="font-bold text-accent-2">
          All teachers
        </Link>
      </main>
    );
  if (editing && key) return <TeacherEditor initial={t} editKey={key} />;
  /** "Add a note" on an uncovered question: open the editor with a heading for it at the end of the notes. */
  const addNote = (q: string) => {
    setT((cur) => (cur ? { ...cur, notes: `${cur.notes ? `${cur.notes.trimEnd()}\n\n` : ""}# ${q.slice(0, 80)}\n` } : cur));
    setEditing(true);
  };

  const link = `${origin}/t/${id}`;
  const share = `Study with my AI teacher ${t.name} on Brightor: ask any doubt by voice, in your language, any time. ${link}`;
  const copy = async () => {
    await navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const remove = async () => {
    if (!key || !confirm(`Delete ${t.name}? Students will no longer be able to study with this teacher.`)) return;
    const res = await fetch(`/api/teachers/${id}`, { method: "DELETE", headers: { "x-edit-key": key } });
    if (res.ok || res.status === 404) {
      forgetTeacher(id);
      router.push("/teachers");
    }
  };

  return (
    <main className="page-col space-y-4 px-4 pb-12 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <Link href="/teachers" className="press inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card" aria-label="Back">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight">{t.name}</h1>
      </div>
      {created && <p className="rounded-[var(--radius)] bg-accent-2-soft p-3 text-sm font-semibold text-success">Your AI teacher is ready. Try a call first, then share the link with your batch on WhatsApp.</p>}
      <div className="card flex items-center gap-4 p-4">
        <TeacherFace t={t} alt="" className="h-20 w-20 rounded-full object-cover object-[50%_28%] ring-2 ring-border" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-extrabold">{t.name}<span className="rounded-full bg-highlight px-2 py-0.5 text-[0.7rem] font-extrabold text-[#1b2433]">AI</span></p>
          <p className="text-sm text-muted">{t.tagline}</p>
          <p className="text-xs text-muted">{(t.notes?.length ?? t.notesChars ?? 0).toLocaleString()} characters of notes</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          const { notes: _notes, ...pub } = t;
          selectTeacher({ ...pub, builtin: false, listed: !!t.listed } as Parameters<typeof selectTeacher>[0]);
          router.push("/live");
        }}
        className="press flex min-h-14 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-accent-strong font-extrabold text-on-accent"
      >
        <PhoneIcon className="h-5 w-5" /> Try a call with {t.name}
      </button>
      {key && <WaitingBanner id={id} editKey={key} />}
      <section className="card space-y-3 p-4">
        <h2 className="font-extrabold">Share with your students</h2>
        <div className="flex items-center gap-2 overflow-hidden rounded-xl bg-surface-2 p-2 pl-3 text-sm">
          <span className="min-w-0 flex-1 truncate font-mono">{link}</span>
          <button type="button" onClick={() => void copy()} className="press inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-xs font-bold">
            {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="press flex min-h-12 items-center justify-center rounded-[var(--radius)] bg-[#25d366] text-base font-extrabold text-[#06301a]">
          Share on WhatsApp
        </a>
      </section>
      {key && account === "on" && <p className="text-center text-sm text-muted">Saved to your phone account: sign in on any device to manage {t.name}.</p>}
      {key && account === "signin" && (
        <p className="text-center text-sm text-muted">
          This dashboard is kept only on this device.{" "}
          <Link href="/login" className="font-bold text-accent-2">
            Sign in with your phone
          </Link>{" "}
          to open it anywhere.
        </p>
      )}
      {key && account === "other" && <p className="text-center text-sm text-muted">This teacher is saved to a different phone account.</p>}
      {/* The inbox is daily work; access and settings below are set once. */}
      {key && <TwinInbox id={id} editKey={key} name={t.name ?? ""} />}
      {key && <TwinAccess id={id} editKey={key} name={t.name ?? ""} initialCode={(t as { joinCode?: string | null }).joinCode ?? null} link={link} />}
      {key && (
        <TwinSettings id={id} editKey={key} name={t.name ?? ""} initial={{ answerMode: t.answerMode, hintsFirst: t.hintsFirst }} plan={(t as { planInfo?: TeacherPlan }).planInfo} />
      )}
      {key && <TwinGaps id={id} editKey={key} />}
      {key && <TwinCheck id={id} editKey={key} />}
      {key && <TwinKnowledge id={id} editKey={key} hasNotes={(t.notes?.length ?? t.notesChars ?? 0) > 0} />}
      {key && <TeacherDashboard id={id} editKey={key} onAddNote={addNote} />}
      {key && <HomeworkEditor id={id} editKey={key} />}
      {key && <ParentReportCard id={id} editKey={key} />}
      {key && <TwinEmbed id={id} name={t.name ?? ""} origin={origin} batchOnly={!!(t as { joinCode?: string | null }).joinCode} />}
      {key && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setEditing(true)} className="press min-h-12 rounded-[var(--radius)] border border-border-strong/50 bg-card font-bold">
            Edit
          </button>
          <button type="button" onClick={() => void remove()} className="press inline-flex min-h-12 items-center justify-center gap-1 rounded-[var(--radius)] border border-danger/40 bg-card font-bold text-danger">
            <TrashIcon className="h-4 w-4" /> Delete
          </button>
        </div>
      )}
    </main>
  );
}
