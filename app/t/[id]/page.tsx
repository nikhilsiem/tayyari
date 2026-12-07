// A teacher's share link (/t/<id>): what students open from the teacher's WhatsApp group.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import TeacherLanding from "@/components/TeacherLanding";
import { getTeacher } from "@/lib/server/teachers";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const t = await getTeacher((await params).id);
  if (!t) return { title: "Teacher not found — Brightor" };
  const title = `Study with ${t.name} — Brightor`;
  const description = t.tagline || `Ask ${t.name} any doubt by voice, in your language, any time.`;
  return { title, description, openGraph: { title, description, images: [{ url: t.portrait }] } };
}

export default async function TeacherLinkPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTeacher((await params).id);
  if (!t) notFound();
  return <TeacherLanding teacher={t} />;
}
