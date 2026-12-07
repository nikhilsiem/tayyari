// A signed-in student's own data, synced between their devices: chats (without photos), practice progress and
// settings. One JSON document per kind. Without DATABASE_URL it lives in memory.
import { dbEnabled, sql } from "./db";

export const DATA_KINDS = ["conversations", "progress", "prefs"] as const;
export type DataKind = (typeof DATA_KINDS)[number];
/** Bytes of JSON per kind: 50 chats of 200 turns fit well under 2 MB without photos. */
export const DATA_LIMITS: Record<DataKind, number> = { conversations: 2_000_000, progress: 100_000, prefs: 20_000 };

const g = globalThis as { __brightorAccountData?: Map<string, unknown> };
const mem = (g.__brightorAccountData ??= new Map<string, unknown>());
export function resetAccountDataForTests(): void {
  mem.clear();
  ready = null;
}

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists account_data (
      account_id text not null,
      kind text not null,
      data jsonb not null,
      updated_at timestamptz not null default now(),
      primary key (account_id, kind)
    )`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export async function getAccountData(accountId: string): Promise<Partial<Record<DataKind, unknown>>> {
  if (!dbEnabled()) {
    const out: Partial<Record<DataKind, unknown>> = {};
    for (const k of DATA_KINDS) if (mem.has(`${accountId}|${k}`)) out[k] = mem.get(`${accountId}|${k}`);
    return out;
  }
  await ensureTable();
  const rows = await sql()`select kind, data from account_data where account_id = ${accountId}`;
  return Object.fromEntries(rows.map((r) => [String(r.kind), r.data]));
}

export async function putAccountData(accountId: string, kind: DataKind, data: unknown): Promise<void> {
  if (!dbEnabled()) {
    mem.set(`${accountId}|${kind}`, data);
    return;
  }
  await ensureTable();
  await sql()`insert into account_data (account_id, kind, data) values (${accountId}, ${kind}, ${JSON.stringify(data)})
    on conflict (account_id, kind) do update set data = excluded.data, updated_at = now()`;
}

export async function deleteAccountData(accountId: string): Promise<void> {
  if (!dbEnabled()) {
    for (const k of DATA_KINDS) mem.delete(`${accountId}|${k}`);
    return;
  }
  await ensureTable();
  await sql()`delete from account_data where account_id = ${accountId}`;
}
