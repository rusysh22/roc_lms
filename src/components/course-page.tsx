import { ArrowRight, BookOpen, Check, CircleHelp, Lock, LockOpen, ScrollText, Table2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { crestOf } from "@/content/crests";
import { lessonKey, lessonsOf, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { hasAccess } from "@/lib/billing";
import { lessonGate } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { snapshot } from "@/server/progress";
import { getUser } from "@/server/user";
import { Medal } from "./medal";
import { Badge, Bar, Button } from "./ui";

type Props = { params: Promise<{ locale: string; slug: string }> };
const icons = { read: BookOpen, quiz: CircleHelp, practice: Table2 };

export async function courseMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = (await getCatalog()).course(slug);
  return c ? { title: c.title[locale as Locale], description: c.summary[locale as Locale] } : {};
}

/** One page for courses and case studies. A case shows its lessons as numbered stages. */
export async function CoursePage({ params }: Props) {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  const user = await getUser();
  const course = (await getCatalog()).course(slug, user);
  if (!course) notFound();
  const t = messages[locale];
  const isCase = course.kind === "case";
  const done = user ? (await snapshot(user.id)).done : new Set<string>();
  const certificate = user && (await db().certificate.findUnique({ where: { userId_courseSlug: { userId: user.id, courseSlug: slug } } }));
  const list = lessonsOf(course);
  const count = list.filter((x) => done.has(lessonKey(slug, x.lesson.slug))).length;
  const left = list.length - count;
  const crest = crestOf(course);
  const groups = isCase ? [{ title: null, free: true, lessons: list }] : course.modules.map((m) => ({ title: m.title[locale], free: m.free, lessons: m.lessons.map((lesson) => ({ lesson, module: m })) }));
  return (
    <>
      <section data-color={course.color} className="cover">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-7 py-9 sm:py-10">
          <div className="max-w-2xl">
            <h1 className="text-4xl leading-[1.08] sm:text-5xl">{course.title[locale]}</h1>
            <p className="mt-3 text-lg leading-7 font-medium">{course.summary[locale]}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {list.length > 0 && <Button asChild size="lg" variant="light"><Link href={`/${locale}/learn/${slug}`}>{left === 0 ? t.courses.review : count ? t.courses.resume : t.courses.start}<ArrowRight aria-hidden="true" /></Link></Button>}
            {certificate && !certificate.revokedAt && <Button asChild size="lg" className="bg-[#07100b] text-white hover:bg-[#26332b]"><Link href={`/${locale}/certificate/${certificate.code}`}><ScrollText aria-hidden="true" />{t.courses.certificate}</Link></Button>}
          </div>
          </div>
          <div data-tier={crest.tier} className="medal-stand flex items-center gap-5 rounded-lg p-4 pr-6 text-white max-sm:w-full sm:flex-col sm:gap-2 sm:px-7 sm:py-5 sm:text-center">
            <Medal crest={crest} label={`${isCase ? t.courses.badgeCase : t.courses.badge}: ${crest.name[locale]}`} className="medal-won w-28 sm:w-40" />
            <div className="max-w-44"><p className="text-lg leading-tight font-bold">{crest.name[locale]}</p><p className="mt-1 text-sm font-medium opacity-90">{list.length > 0 && !left ? t.courses.badgeWon : t.courses.badgeGoal}</p></div>
          </div>
        </div>
      </section>
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-[1fr_18rem] lg:gap-12">
        <ol className="space-y-8">
          {groups.map((g, i) => (
            <li key={i}>
              {g.title && (
                <div className="mb-3 flex items-center justify-between gap-4">
                  <h2 className="flex items-center gap-3 text-xl"><span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-foreground text-base text-background">{i + 1}</span>{g.title}</h2>
                  {!hasAccess(user) && <Badge tone={g.free ? "ok" : "off"} icon={g.free ? LockOpen : Lock}>{g.free ? t.courses.freeModule : t.paid}</Badge>}
                </div>
              )}
              <ol className="panel divide-y overflow-hidden">
                {g.lessons.map(({ lesson, module }, n) => {
                  const gate = lessonGate(user, course, lesson.slug, done);
                  const complete = done.has(lessonKey(slug, lesson.slug));
                  const locked = !gate.open && gate.why !== "sign-in" ? true : !user && !module.free;
                  const Icon = icons[lesson.type];
                  const body = (
                    <>
                      <span className={`flex size-9 shrink-0 items-center justify-center rounded-sm font-bold ${complete ? "bg-primary text-primary-foreground" : locked ? "bg-muted" : "border-2 border-primary text-primary-text"}`}>
                        {complete ? <Check className="size-5" aria-hidden="true" /> : locked ? <Lock className="size-4" aria-hidden="true" /> : isCase ? n + 1 : <Icon className="size-4.5" aria-hidden="true" />}
                      </span>
                      <span className="flex-1 font-semibold">{isCase && <span className="sr-only">{t.stage} {n + 1}: </span>}{lesson.title[locale]}{complete && <span className="sr-only"> ({t.done})</span>}</span>
                      <span className="text-sm font-medium text-muted-foreground tabular-nums">{lesson.minutes} {t.minutes}</span>
                    </>
                  );
                  const row = "flex min-h-16 items-center gap-4 px-4 py-2";
                  // Paid lessons lead to pricing, lessons waiting for their turn are plain text.
                  return (
                    <li key={lesson.slug}>
                      {!gate.open && gate.why === "order"
                        ? <div className={`${row} text-muted-foreground`}>{body}</div>
                        : <Link href={`/${locale}/learn/${slug}/${lesson.slug}`} className={`${row} hover:bg-primary-soft`}>{body}</Link>}
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
        <aside className="space-y-6 max-lg:row-start-1">
          {count > 0 && <div><p className="mb-2 text-lg font-bold tabular-nums">{count} / {list.length} {isCase ? t.stages : t.lessons}</p><Bar value={count / list.length} label={course.title[locale]} className="h-3" /></div>}
          <div className="max-lg:hidden">
            <h2 className="text-lg">{t.courses.outcomes}</h2>
            <ul className="mt-3 space-y-2.5 font-medium">
              {course.outcomes.map((o) => <li key={o.id} className="flex gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary-text" />{o[locale]}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
