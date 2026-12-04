import { Suspense } from "react";
import TeacherManage from "@/components/TeacherManage";

export const metadata = { title: "Your AI teacher — Tayyari" };

export default async function ManageTeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="scroll-area absolute inset-0">
      <Suspense>
        <TeacherManage id={id} />
      </Suspense>
    </div>
  );
}
