// Work to finish after the response: next/server after() inside a request, or a detached promise outside one (tests,
// scripts). Errors are logged, never thrown.
import { after } from "next/server";

export function later(label: string, task: () => Promise<unknown>): void {
  const run = () => task().catch((e) => console.warn(`[${label}]`, (e as Error).message));
  try {
    after(run);
  } catch {
    void run();
  }
}
