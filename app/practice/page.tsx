import PracticeClient from "@/components/PracticeClient";
import { loadQuestions } from "@/lib/ui/content";

export const metadata = { title: "Practice — Tayyari" };
// Re-read content/questions.json per request so newly produced content shows up without a rebuild.
export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const questions = await loadQuestions();
  return <PracticeClient questions={questions} />;
}
