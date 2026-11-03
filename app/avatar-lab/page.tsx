// Dev-only avatar calibration bench. Hidden in production unless AVATAR_LAB_PAGE=1.
import { notFound } from "next/navigation";
import AvatarLab from "./AvatarLab";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.AVATAR_LAB_PAGE !== "1") notFound();
  return <AvatarLab />;
}
