import { notFound, redirect } from "next/navigation";
import { lessonKey, lessonsOf, type Locale } from "@/content/types";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

/** Sends the learner to the first unfinished lesson. */
export default async function Page({ params }: { params: Promise<{ locale: string; course: string }> }) {
  const { locale, course: slug } = await params;
  const user = await requireUser(locale as Locale, `/learn/${slug}`);
  const course = (await getCatalog()).course(slug, user);
  if (!course || !lessonsOf(course).length) notFound();
  const { done } = await snapshot(user.id);
  const list = lessonsOf(course);
  const next = list.find((x) => !done.has(lessonKey(slug, x.lesson.slug))) ?? list[0];
  redirect(`/${locale}/learn/${slug}/${next.lesson.slug}`);
}
