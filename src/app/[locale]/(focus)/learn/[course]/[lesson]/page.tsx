import { Check, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Quiz } from "@/components/quiz";
import { ReadBar, Reading } from "@/components/reading";
import { Practice } from "@/components/practice";
import { Crumb } from "@/components/crumb";
import { Bar } from "@/components/ui";
import { coursePath } from "@/components/course-path";
import { lessonKey, lessonsOf, levelPoints, type Course, type Locale } from "@/content/types";
import { shortcuts } from "@/content/shortcut-keys";
import { isGroup } from "@/content/shortcuts";
import { messages } from "@/i18n/messages";
import { lessonGate } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { practiceView } from "@/server/practice-view";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string; course: string; lesson: string }> };
const find = (course: Course | undefined, slug: string) => course && lessonsOf(course).find((x) => x.lesson.slug === slug)?.lesson;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, course, lesson } = await params;
  return { title: find((await getCatalog()).course(course), lesson)?.title[locale as Locale] };
}
/** Where the learner is in a case study. */
function Stages({ at, count, label }: { at: number; count: number; label: string }) {
  return (
    <div className="mb-5">
      <div aria-hidden="true" className="flex gap-1.5">{Array.from({ length: count }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-xs ${i < at ? "bg-primary" : i === at ? "bg-foreground" : "bg-muted"}`} />)}</div>
      <p className="mt-2 font-bold">{label} {at + 1} / {count}</p>
    </div>
  );
}
export default async function Page({ params }: Props) {
  const { locale: l, course: courseSlug, lesson: slug } = await params;
  const locale = l as Locale;
  const user = await requireUser(locale, `/learn/${courseSlug}/${slug}`);
  const catalog = await getCatalog();
  const course = catalog.course(courseSlug, user);
  const lesson = find(course, slug);
  if (!course || !lesson) notFound();
  const { done } = await snapshot(user.id);
  const gate = lessonGate(user, course, slug, done);
  if (!gate.open) redirect(gate.why === "order" ? `/${locale}/learn/${courseSlug}/${gate.first}` : `/${locale}/pricing`);

  const t = messages[locale];
  const list = lessonsOf(course);
  const at = list.findIndex((x) => x.lesson.slug === slug);
  const after = list[at + 1];
  const home = coursePath(locale, course);
  const isCase = course.kind === "case";
  const next = after
    ? { href: `/${locale}/learn/${courseSlug}/${after.lesson.slug}`, label: isCase ? t.lesson.nextStage : t.lesson.next }
    : { href: home, label: isCase ? t.lesson.backCase : t.lesson.back };
  const complete = done.has(lessonKey(courseSlug, slug));
  const back = <Crumb href={home} label={course.title[locale]} />;

  if (lesson.type === "practice") {
    const ex = catalog.anyExercise(lesson.exercise);
    if (!ex) notFound();
    const { exercise, saved } = await practiceView(ex, user.id);
    return <Practice key={ex.id} exercise={exercise} saved={saved} signedIn points={levelPoints[ex.level]} next={next} top={isCase ? <>{back}<Stages at={at} count={list.length} label={t.stage} /></> : back} />;
  }
  const count = list.filter((x) => done.has(lessonKey(courseSlug, x.lesson.slug))).length;
  return (
    <div className="flex min-h-0 flex-1">
      <aside className="hidden w-76 shrink-0 overflow-y-auto border-r bg-surface p-5 lg:block">
        {back}
        <Bar value={count / list.length} label={t.lesson.outline} />
        <nav aria-label={t.lesson.outline} className="mt-5 space-y-5">
          {course.modules.map((m, i) => (
            <div key={i}>
              <p className="font-bold">{m.title[locale]}</p>
              <ul className="mt-1.5">
                {m.lessons.map((x) => {
                  const open = lessonGate(user, course, x.slug, done).open;
                  const ok = done.has(lessonKey(courseSlug, x.slug));
                  const row = "flex items-start gap-2.5 rounded-md px-2 py-2 text-sm";
                  const icon = ok ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" /> : open ? <span className="mt-1 size-3 shrink-0 border-2 border-primary" /> : <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />;
                  return (
                    <li key={x.slug}>
                      {open
                        ? <Link href={`/${locale}/learn/${courseSlug}/${x.slug}`} aria-current={x.slug === slug ? "page" : undefined} className={`${row} hover:bg-muted aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold`}>{icon}{x.title[locale]}</Link>
                        : <span className={`${row} text-muted-foreground`}>{icon}{x.title[locale]}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto" data-scroll="">
        <article key={slug} className="anim-rise mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 lg:py-12">
          <div className="lg:hidden">{back}</div>
          <h1 className="text-3xl leading-tight sm:text-4xl">{lesson.title[locale]}</h1>
          {lesson.type === "read" ? (
            <Reading blocks={lesson.blocks} locale={locale} keys={Object.fromEntries(lesson.blocks.flatMap((b) => (b.k === "keys" && isGroup(b.group) ? [[b.group, shortcuts[b.group]]] : [])))} />
          ) : (
            <Quiz course={courseSlug} lesson={slug} next={next} questions={lesson.questions.map(({ q, options }) => ({ q: q[locale], options: options.map((o) => o[locale]) }))} />
          )}
        </article>
        {lesson.type === "read" && <ReadBar key={`bar-${slug}`} course={courseSlug} lesson={slug} next={next} done={complete} minutes={lesson.minutes} />}
      </div>
    </div>
  );
}
