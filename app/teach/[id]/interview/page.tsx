import TwinInterview from "@/components/TwinInterview";

export const metadata = { title: "Teach your AI how you teach — Brightor" };

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="scroll-area absolute inset-0">
      <TwinInterview id={id} />
    </div>
  );
}
