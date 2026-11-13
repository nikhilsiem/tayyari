// Dev-only harness for the hosted-avatar pipeline (lib/client/simli*.ts) against a mock Simli, or against
// the real one once the keys are set. Hidden in production unless AVATAR_TEST_PAGE=1.
import { notFound } from "next/navigation";
import AvatarTest from "./AvatarTest";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.AVATAR_TEST_PAGE !== "1") notFound();
  return <AvatarTest />;
}
