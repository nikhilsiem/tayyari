"use client";
// Teacher invite link: /teach/join?token=... sets the teacher cookie and opens the portal.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function Inner() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [msg, setMsg] = useState("Signing you in...");

  useEffect(() => {
    if (!token) return setMsg("This link is missing its invite code. Ask for a new invite link.");
    void (async () => {
      const res = await fetch("/api/teach/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
      if (res?.ok) return router.replace("/teach");
      setMsg(res?.status === 401 ? "This invite link is not valid any more. Ask for a new one." : "Could not sign you in right now. Please try again in a minute.");
    })();
  }, [token, router]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-extrabold">Tayyari for teachers</h1>
      <p className="text-muted">{msg}</p>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
