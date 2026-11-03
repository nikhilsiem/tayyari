// Dev-only harness for the voice engine (lib/client/voice-session.ts), used by the Playwright
// end-to-end check. Hidden in production unless VOICE_TEST_PAGE=1.
import { notFound } from "next/navigation";
import VoiceTest from "./VoiceTest";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.VOICE_TEST_PAGE !== "1") notFound();
  return <VoiceTest />;
}
