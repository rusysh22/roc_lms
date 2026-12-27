import { NewItem } from "@/components/cms/fields";
import { ExerciseRows } from "@/components/cms/lists";
import { PageHead } from "@/components/ui";
import { lessonsOf, type Course, type Exercise, type Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { messages } from "@/i18n/messages";
import { createExercise } from "@/server/cms-actions";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const [c, t] = [cms[locale], messages[locale]];
  const [rows, courses] = await Promise.all([
    db().exercise.findMany({ where: { status: { not: "DELETED" } }, orderBy: [{ position: "desc" }, { id: "asc" }] }),
    db().course.findMany({ where: { status: { not: "DELETED" } } }),
  ]);
  const used = new Map<string, string>();
  for (const x of courses.map((r) => r.data as unknown as Course)) for (const { lesson } of lessonsOf(x)) if (lesson.type === "practice") used.set(lesson.exercise, x.title[locale]);
  return (
    <div className="wrap">
      <PageHead title={c.nav.exercises}><NewItem label={c.list.newExercise} eg="exercise" action={createExercise.bind(null, locale)} /></PageHead>
      <ExerciseRows items={rows.map((r) => { const e = r.data as unknown as Exercise; return { id: e.id, title: e.title[locale], fn: e.fn === "CASE" ? "" : e.fn, topic: t.topics[e.topic], level: t.levels[e.level], used: used.get(e.id) ?? "", status: r.status as "DRAFT" | "PUBLISHED" }; })} />
    </div>
  );
}
