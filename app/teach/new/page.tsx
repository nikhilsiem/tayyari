import TeacherEditor from "@/components/TeacherEditor";

export const metadata = { title: "Create your AI teacher — Tayyari" };

export default function NewTeacherPage() {
  return (
    <div className="scroll-area absolute inset-0">
      <TeacherEditor />
    </div>
  );
}
