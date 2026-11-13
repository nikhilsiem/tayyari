// Neon Postgres over HTTP (works in serverless functions). Only used for pilot data: students,
// usage counters and answer reports. Without DATABASE_URL everything here is a no-op.
import { neon } from "@neondatabase/serverless";

export type Row = Record<string, unknown>;
export type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Row[]>;

let override: Sql | null = null;
/** Tests inject a fake database here. */
export function setSqlForTests(f: Sql | null): void {
  override = f;
}

export function dbEnabled(): boolean {
  return !!override || !!process.env.DATABASE_URL;
}

let client: Sql | null = null;
export function sql(): Sql {
  if (override) return override;
  client ??= neon(process.env.DATABASE_URL!) as unknown as Sql;
  return client;
}
