import "server-only";
import { cache } from "react";
import { basePrograms } from "@/content/certificates";
import { lessonsOf, type Course, type Exercise, type SiteData, type Talk } from "@/content/types";
import type { ContentStatus } from "@/generated/prisma/enums";
import { defaultCategories } from "@/lib/talks";
import { db } from "./db";

type Viewer = { role: string } | null | undefined;
type Entry<T> = { item: T; status: ContentStatus };

function build(version: number, site: SiteData, courseRows: Entry<Course>[], exerciseRows: Entry<Exercise>[], talks: Talk[]) {
  const live = courseRows.filter((r) => r.status === "PUBLISHED").map((r) => r.item);
  // Exercises inside a free stage are free, whatever their own switch says.
  const free = new Set<string>();
  const staged = new Map<string, string>();
  for (const course of live)
    for (const { lesson, module } of lessonsOf(course))
      if (lesson.type === "practice") {
        if (module.free) free.add(lesson.exercise);
        if (course.kind === "case") staged.set(lesson.exercise, course.slug);
      }
  const exercises = new Map(exerciseRows.map((r) => [r.item.id, { ...r, item: { ...r.item, free: r.item.free || free.has(r.item.id) } }]));
  const courseMap = new Map(courseRows.map((r) => [r.item.slug, r]));
  const visible = (status: ContentStatus | undefined, viewer: Viewer) =>
    status === "PUBLISHED" || (status === "DRAFT" && viewer?.role === "ADMIN");
  return {
    version,
    site,
    /** Published webinars and videos. What a visitor may open is decided in src/server/talks.ts. */
    talks,
    categories: site.categories ?? defaultCategories,
    programs: site.programs ?? basePrograms,
    signer: site.signer ?? null,
    /** Published courses and case studies, in the owner's order. */
    all: live,
    courses: live.filter((c) => c.kind === "course"),
    cases: live.filter((c) => c.kind === "case"),
    /** Practice library. Stages of a case study are only listed in their case. */
    exercises: [...exercises.values()].filter((r) => r.status === "PUBLISHED" && !staged.has(r.item.id)).map((r) => r.item),
    /** Everything that can be solved, the stages of case studies included. */
    solvable: [...exercises.values()].filter((r) => r.status === "PUBLISHED").length,
    /** Published entries, plus drafts when an admin is looking. */
    course: (slug: string, viewer?: Viewer) => {
      const r = courseMap.get(slug);
      return r && visible(r.status, viewer) ? r.item : undefined;
    },
    exercise: (id: string, viewer?: Viewer) => {
      const r = exercises.get(id);
      return r && visible(r.status, viewer) ? r.item : undefined;
    },
    /** Any status, for certificates and statistics about past work. */
    anyCourse: (slug: string) => courseMap.get(slug)?.item,
    anyExercise: (id: string) => exercises.get(id)?.item,
    caseOf: (exerciseId: string) => staged.get(exerciseId),
  };
}
export type Catalog = ReturnType<typeof build>;

const store = globalThis as unknown as { catalog?: Catalog };

/** All content. Kept in memory until the version number in the Site row changes. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const site = await db().site.findUnique({ where: { id: 1 } });
  if (!site) throw new Error("No content yet. Run: npm run db:seed");
  if (store.catalog?.version === site.version) return store.catalog;
  const [courses, exercises, talks] = await Promise.all([
    db().course.findMany({ orderBy: [{ position: "asc" }, { slug: "asc" }] }),
    db().exercise.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }] }),
    db().talk.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ createdAt: "desc" }, { slug: "asc" }] }),
  ]);
  // Rows are only written through validated CMS actions and the seed.
  store.catalog = build(
    site.version, site.data as unknown as SiteData,
    courses.map((r) => ({ item: r.data as unknown as Course, status: r.status })),
    exercises.map((r) => ({ item: r.data as unknown as Exercise, status: r.status })),
    talks.map((r) => ({ ...(r.data as unknown as Talk), added: r.createdAt.toISOString() })),
  );
  return store.catalog;
});
