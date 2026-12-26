import { notFound } from "next/navigation";
import { CourseEditor } from "@/components/cms/course-editor";
import type { Course, Exercise, Locale } from "@/content/types";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  await requireAdmin();
  const [row, exercises] = await Promise.all([
    db().course.findFirst({ where: { slug, status: { not: "DELETED" } } }),
    db().exercise.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ position: "asc" }, { id: "asc" }] }),
  ]);
  if (!row) notFound();
  const options = exercises.map((e) => e.data as unknown as Exercise).map((e) => ({ id: e.id, title: e.title[locale as Locale], topic: e.topic }));
  return <CourseEditor key={slug} course={row.data as unknown as Course} status={row.status as "DRAFT" | "PUBLISHED"} exercises={options} />;
}
