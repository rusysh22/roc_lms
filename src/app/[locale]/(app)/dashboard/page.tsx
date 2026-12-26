import { ArrowRight, Check, Flame, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CourseGrid } from "@/components/course-grid";
import { Ninja } from "@/components/ninja";
import { NinjaCardButton } from "@/components/ninja-card";
import { TileGrid } from "@/components/nav";
import { navUser } from "@/components/shell";
import { Bar, Button } from "@/components/ui";
import { ninjaOf, rankAt } from "@/content/ninja";
import { badges } from "@/content/badges";
import { lessonKey, lessonsOf, levelPoints, type Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { addDays, jakartaDay, levelFor } from "@/lib/progress";
import { canPractice, lessonGate } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.nav.home };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await requireUser(locale, "/dashboard");
  if (!user.startCourse) redirect(`/${locale}/welcome`);
  const t = messages[locale];
  const [catalog, s] = [await getCatalog(), await snapshot(user.id)];
  const level = levelFor(s.points);
  const today = jakartaDay();
  const weekday = (new Date(today).getUTCDay() + 6) % 7;

  // Next lesson: the chosen course first, then the others, skipping locked ones.
  const order = [...catalog.all].sort((a, b) => Number(b.slug === user.startCourse) - Number(a.slug === user.startCourse));
  const next = order
    .map((course) => ({ course, x: lessonsOf(course).find((l) => !s.done.has(lessonKey(course.slug, l.lesson.slug))) }))
    .find(({ course, x }) => x && lessonGate(user, course, x.lesson.slug, s.done).open);
  const open = catalog.exercises.filter((e) => canPractice(user, e) && !s.solved.has(e.id));
  const daily = open.length ? open[Number(today.replaceAll("-", "")) % open.length] : null;
  const closest = badges.filter((b) => s.metrics[b.metric] < b.goal).sort((a, b) => s.metrics[b.metric] / b.goal - s.metrics[a.metric] / a.goal).slice(0, 3);
  const lessons = next ? lessonsOf(next.course) : [];
  const count = next ? lessons.filter((l) => s.done.has(lessonKey(next.course.slug, l.lesson.slug))).length : 0;
  const finished = (list: typeof catalog.all) => `${list.filter((c) => s.finished.includes(c.slug)).length} / ${list.length}`;
  const started = catalog.all.filter((c) => c.slug !== next?.course.slug && !s.finished.includes(c.slug) && lessonsOf(c).some((l) => s.done.has(lessonKey(c.slug, l.lesson.slug)))).slice(0, 3);

  return (
    <div className="wrap pt-6 sm:pt-10">
      <div className="flex items-center gap-4">
        <NinjaCardButton id={user.id} label={t.ninja.card} className="rounded-lg transition-transform hover:-translate-y-0.5"><Ninja look={ninjaOf(user)} alive className="size-16 rounded-lg sm:size-20" /></NinjaCardButton>
        <div><h1 className="text-3xl sm:text-4xl">{fill(t.dash.hello, { name: user.name.split(" ")[0] })}</h1><p className="mt-1 text-lg font-bold text-primary-text">{t.ninja.ranks[rankAt(level.level)]}</p></div>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section data-color={next?.course.color ?? "forest"} className="cover flex min-h-64 flex-col justify-between gap-8 rounded-lg p-6 sm:p-8">
          {next?.x ? (
            <>
              <div>
                <h2 className="max-w-xl text-3xl leading-tight sm:text-4xl">{next.x.lesson.title[locale]}</h2>
                <p className="mt-2 text-lg font-semibold">{next.course.title[locale]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <Button asChild size="lg" variant="light" className="max-sm:w-full"><Link href={`/${locale}/learn/${next.course.slug}/${next.x.lesson.slug}`}>{s.done.size ? t.courses.resume : t.courses.start}<ArrowRight aria-hidden="true" /></Link></Button>
                <div className="flex min-w-48 flex-1 items-center gap-4 font-bold tabular-nums"><Bar value={count / lessons.length} label={next.course.title[locale]} className="h-3 flex-1 bg-black/25 [&>div]:bg-current" />{count} / {lessons.length}</div>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-3xl">{t.dash.allDone}</h2>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" variant="light"><Link href={`/${locale}/cases`}>{t.nav.cases}<ArrowRight aria-hidden="true" /></Link></Button>
                {!user.premiumAt && <Button asChild size="lg" className="bg-[#07100b] text-white hover:bg-[#26332b]"><Link href={`/${locale}/pricing`}>{t.practice.lockedCta}</Link></Button>}
              </div>
            </>
          )}
        </section>
        <section className="panel flex flex-col justify-between gap-6 p-6">
          <div>
            <div className="flex items-center justify-between"><h2 className="text-xl">{t.dash.week}</h2><p className="flex items-center gap-1.5 font-bold text-points"><Flame aria-hidden="true" className="size-5" />{s.streak.current} {t.dash.streak}</p></div>
            <ol className="mt-4 grid grid-cols-7 gap-1.5">
              {t.dash.days.map((d, i) => {
                const on = s.days.has(addDays(today, i - weekday));
                return (
                  <li key={d} className="text-center text-xs font-semibold">
                    <span className={`mb-1.5 flex aspect-square items-center justify-center rounded-sm border-2 ${on ? "border-primary bg-primary text-primary-foreground" : i === weekday ? "border-primary" : "border-transparent bg-muted"}`}>{on && <Check aria-label={t.done} className="size-5" />}</span>{d}
                  </li>
                );
              })}
            </ol>
          </div>
          <div>
            <div className="flex items-center justify-between"><p className="text-xl font-bold">{t.dash.level} {level.level}</p><p className="flex items-center gap-1.5 font-bold text-points tabular-nums"><Trophy aria-hidden="true" className="size-5" />{s.points} {t.points}</p></div>
            <Bar className="mt-3 h-3" value={level.ratio} label={t.dash.level} />
            <p className="mt-2 text-sm font-medium text-muted-foreground">{fill(t.dash.toNext, { n: level.remaining, level: level.level + 1 })}</p>
          </div>
        </section>
      </div>

      <h2 className="mt-10 mb-4 text-2xl">{t.dash.menu}</h2>
      <TileGrid area="app" user={await navUser()} skip="dashboard" notes={{ courses: finished(catalog.courses), cases: finished(catalog.cases), practice: `${catalog.exercises.filter((e) => s.solved.has(e.id)).length} / ${catalog.exercises.length}` }} />

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {daily && (
          <section className="flex flex-col justify-between gap-6 rounded-lg border-2 border-points bg-points-soft p-6">
            <div><h2 className="text-xl">{t.dash.today}</h2><p className="mt-1 text-lg font-medium">{daily.title[locale]}</p></div>
            <Button asChild className="self-start"><Link href={`/${locale}/practice/${daily.id}`}>+{levelPoints[daily.level]} {t.points}<ArrowRight aria-hidden="true" /></Link></Button>
          </section>
        )}
        {closest.length > 0 && (
          <section className="panel p-6">
            <div className="flex items-baseline justify-between"><h2 className="text-xl">{t.dash.closest}</h2><Link href={`/${locale}/progress`} className="link">{t.dash.all}</Link></div>
            <ul className="mt-4 space-y-3.5">
              {closest.map((b) => <li key={b.id}><p className="mb-1.5 flex justify-between font-semibold"><span>{b.title[locale]}</span><span className="tabular-nums">{s.metrics[b.metric]} / {b.goal}</span></p><Bar value={s.metrics[b.metric] / b.goal} label={b.title[locale]} /></li>)}
            </ul>
          </section>
        )}
      </div>
      {started.length > 0 && <><h2 className="mt-10 mb-4 text-2xl">{t.dash.yourCourses}</h2><CourseGrid locale={locale} courses={started} done={s.done} /></>}
    </div>
  );
}
