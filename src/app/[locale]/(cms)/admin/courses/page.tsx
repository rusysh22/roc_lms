import { NewItem } from "@/components/cms/fields";
import { CourseRows } from "@/components/cms/lists";
import { PageHead } from "@/components/ui";
import { lessonsOf, type Course, type Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { createCourse } from "@/server/cms-actions";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const rows = await db().course.findMany({ where: { status: { not: "DELETED" } }, orderBy: [{ position: "asc" }, { slug: "asc" }] });
  const items = rows.map((r) => ({ ...(r.data as unknown as Course), status: r.status as "DRAFT" | "PUBLISHED" })).filter((x) => x.kind === "course");
  return (
    <div className="wrap">
      <PageHead title={c.nav.courses}><NewItem label={c.list.newCourse} eg="title" action={createCourse.bind(null, locale, "course")} /></PageHead>
      <CourseRows items={items.map((x) => ({ slug: x.slug, title: x.title, color: x.color, cover: x.cover, kind: x.kind, lessons: lessonsOf(x).length, status: x.status }))} />
    </div>
  );
}
