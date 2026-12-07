"use client";
// Last-resort error screen for a crash in the root layout; reports it to Sentry.
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, textAlign: "center" }}>
        <h1>Something went wrong</h1>
        <p>Please try again. If it keeps happening, tell your teacher.</p>
        <button type="button" onClick={() => reset()} style={{ minHeight: 48, padding: "0 24px", borderRadius: 999 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
