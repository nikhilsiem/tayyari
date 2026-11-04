"use client";
// Previous chats: grouped Today / Yesterday / Earlier, searchable, rename and delete.
import Link from "next/link";
import { useMemo, useState } from "react";
import type { LanguageCode } from "@/lib/types";
import { conversations, dayBucket, useConversations, type Conversation } from "@/lib/ui/history";
import { t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import AppShell from "./AppShell";
import { ChatIcon, EditIcon, MicIcon, MoreIcon, PlusIcon, SearchIcon, TrashIcon } from "./icons";
import Sheet from "./Sheet";

const snippet = (c: Conversation) =>
  (c.items[c.items.length - 1]?.content ?? "").replace(/\$\$?[^$]*\$\$?/g, "…").replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();

export const when = (at: number) =>
  dayBucket(at) === "today" ? new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : new Date(at).toLocaleDateString([], { day: "numeric", month: "short" });

export function ChatRow({ c, lang, onMore }: { c: Conversation; lang: LanguageCode; onMore?: () => void }) {
  const voice = c.mode === "voice";
  return (
    <div className="flex items-center gap-1">
      <Link href={`/chat?id=${c.id}`} className="press flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 hover:bg-surface-2">
        <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${voice ? "bg-accent-2-soft text-accent-2" : "bg-accent-soft text-accent-strong"}`} title={t(lang, voice ? "modeVoice" : "modeText")}>
          {voice ? <MicIcon className="h-5 w-5" /> : <ChatIcon className="h-5 w-5" />}
          <span className="sr-only">{t(lang, voice ? "modeVoice" : "modeText")}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{c.title}</span>
          <span className="mt-0.5 flex items-baseline gap-2 text-sm text-muted">
            <span className="min-w-0 flex-1 truncate">{snippet(c)}</span>
            <span className="shrink-0 text-xs tabular">{when(c.updatedAt)}</span>
          </span>
        </span>
      </Link>
      {onMore && (
        <button type="button" onClick={onMore} aria-label={t(lang, "chatOptions")} className="press inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2">
          <MoreIcon className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export default function ChatsScreen() {
  const { lang } = usePrefs();
  const { list, ready } = useConversations();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<Conversation | null>(null);
  const [renaming, setRenaming] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  const [name, setName] = useState("");

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = needle ? list.filter((c) => c.title.toLowerCase().includes(needle) || c.items.some((h) => h.content.toLowerCase().includes(needle))) : list;
    const g = { today: [] as Conversation[], yesterday: [] as Conversation[], earlier: [] as Conversation[] };
    for (const c of hits) g[dayBucket(c.updatedAt)].push(c);
    return g;
  }, [list, q]);
  const total = groups.today.length + groups.yesterday.length + groups.earlier.length;

  return (
    <AppShell>
      <div className="scroll-area absolute inset-0">
        <header className="glass sticky top-0 z-10 border-b border-border px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="page-col">
            <div className="flex items-center gap-2">
              <h1 className="flex-1 text-2xl font-extrabold tracking-tight">{t(lang, "chatsTitle")}</h1>
              <Link href="/chat" className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-strong px-4 text-sm font-bold text-on-accent">
                <PlusIcon className="h-4 w-4" /> {t(lang, "newChat")}
              </Link>
            </div>
            {list.length > 0 && (
              <label className="mt-3 flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3.5 focus-within:border-accent-2">
                <SearchIcon className="h-4 w-4 text-muted" />
                <span className="sr-only">{t(lang, "searchChats")}</span>
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, "searchChats")} className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none" />
              </label>
            )}
          </div>
        </header>
        <main className="page-col px-2 pb-8 pt-2">
          {!ready ? (
            <div className="flex flex-col gap-3 px-2 pt-4" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="skeleton h-11 w-11 shrink-0 rounded-full" />
                  <span className="flex-1 space-y-2">
                    <span className="skeleton block h-3.5 w-2/3" />
                    <span className="skeleton block h-3 w-full" />
                  </span>
                </div>
              ))}
            </div>
          ) : ready && list.length === 0 ? (
            <div className="fade-up flex flex-col items-center px-6 pt-16 text-center">
              <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
                <ChatIcon className="h-9 w-9" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold">{t(lang, "noChats")}</h2>
              <p className="mt-1 max-w-xs text-sm text-muted">{t(lang, "noChatsBody")}</p>
              <div className="mt-5 flex gap-2">
                <Link href="/live" className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-accent-2 px-5 font-bold text-on-accent-2">
                  <MicIcon className="h-4 w-4" /> {t(lang, "navLive")}
                </Link>
                <Link href="/chat" className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-5 font-bold">
                  <ChatIcon className="h-4 w-4" /> {t(lang, "typeTitle")}
                </Link>
              </div>
            </div>
          ) : ready && total === 0 ? (
            <p className="px-4 pt-10 text-center text-muted">{t(lang, "noResults", { q })}</p>
          ) : (
            (["today", "yesterday", "earlier"] as const).map(
              (k) =>
                groups[k].length > 0 && (
                  <section key={k} className="mt-3">
                    <h2 className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-muted">{t(lang, k)}</h2>
                    {groups[k].map((c) => (
                      <ChatRow key={c.id} c={c} lang={lang} onMore={() => setMenu(c)} />
                    ))}
                  </section>
                ),
            )
          )}
        </main>
      </div>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.title} closeLabel={t(lang, "close")}>
        <div className="flex flex-col pb-2">
          <button type="button" onClick={() => (setName(menu!.title), setRenaming(menu), setMenu(null))} className="press flex min-h-13 items-center gap-3 rounded-xl px-2 font-semibold hover:bg-surface-2">
            <EditIcon className="h-5 w-5" /> {t(lang, "rename")}
          </button>
          <button type="button" onClick={() => (setDeleting(menu), setMenu(null))} className="press flex min-h-13 items-center gap-3 rounded-xl px-2 font-semibold text-danger hover:bg-surface-2">
            <TrashIcon className="h-5 w-5" /> {t(lang, "deleteChat")}
          </button>
        </div>
      </Sheet>
      <Sheet open={!!renaming} onClose={() => setRenaming(null)} title={t(lang, "renameTitle")} closeLabel={t(lang, "close")}>
        <form
          className="flex flex-col gap-3 pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            conversations.rename(renaming!.id, name);
            setRenaming(null);
          }}
        >
          <input data-autofocus value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className="min-h-12 rounded-xl border border-border bg-bg px-3 text-base" aria-label={t(lang, "renameTitle")} />
          <button type="submit" disabled={!name.trim()} className="press min-h-12 rounded-2xl bg-accent-strong font-bold text-on-accent disabled:opacity-45">
            {t(lang, "save")}
          </button>
        </form>
      </Sheet>
      <Sheet open={!!deleting} onClose={() => setDeleting(null)} title={t(lang, "deleteChat")} closeLabel={t(lang, "close")}>
        <p className="text-muted">{t(lang, "deleteChatQ")}</p>
        <div className="mt-4 flex gap-2 pb-2">
          <button type="button" data-autofocus onClick={() => setDeleting(null)} className="press min-h-12 flex-1 rounded-2xl border border-border font-semibold">
            {t(lang, "cancel")}
          </button>
          <button type="button" onClick={() => (conversations.remove(deleting!.id), setDeleting(null))} className="press min-h-12 flex-1 rounded-2xl bg-danger font-bold text-on-accent">
            {t(lang, "clearHistoryYes")}
          </button>
        </div>
      </Sheet>
    </AppShell>
  );
}
