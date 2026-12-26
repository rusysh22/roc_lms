import { notFound } from "next/navigation";
import { ExerciseEditor } from "@/components/cms/exercise-editor";
import type { Exercise } from "@/content/types";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  const row = await db().exercise.findFirst({ where: { id, status: { not: "DELETED" } } });
  if (!row) notFound();
  return <ExerciseEditor key={id} exercise={row.data as unknown as Exercise} status={row.status as "DRAFT" | "PUBLISHED"} />;
}
