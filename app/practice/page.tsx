import PracticeClient from "@/components/PracticeClient";
import { loadQuestions, samplePractice } from "@/lib/ui/content";

export const metadata = { title: "Practice — Brightor" };
// Re-read content/questions*.json per request so newly produced content shows up without a rebuild; imported PYQs are sampled.
export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const all = await loadQuestions();
  return <PracticeClient questions={all && samplePractice(all)} />;
}
