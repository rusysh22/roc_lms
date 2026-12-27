import { ArrowRight, Check, Flame, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AboutAsk } from "@/components/about-form";
import { CourseGrid } from "@/components/course-grid";
import { Coach, Offers, type Offer } from "@/components/home";
import { Tour } from "@/components/tour";
import { Leaf, LiveBadge } from "@/components/talks";
import { Trail, type Stop } from "@/components/trail";
import { NinjaCardButton } from "@/components/ninja-card";
import { Rank } from "@/components/rank";
import { TileGrid } from "@/components/nav";
import { navUser } from "@/components/shell";
import { Bar, Button } from "@/components/ui";
import { aboutOf } from "@/content/about";
import { ninjaOf } from "@/content/ninja";
import { badges } from "@/content/badges";
import { lessonKey, lessonsOf, levelPoints, type Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { billingOf, hasAccess } from "@/lib/billing";
import { clock, formatDay, when } from "@/lib/day";
import { rupiah } from "@/lib/pricing";
import { addDays, jakartaDay, levelFor } from "@/lib/progress";
import { canPractice, lessonGate } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { talksFor } from "@/server/talks";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.nav.home };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await requireUser(locale, "/dashboard");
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

  // A session within a week is worth a place here.
  const [soon] = (await talksFor(locale)).next;
  const talk = soon && Date.parse(soon.start) - new Date().getTime() < 7 * 86400_000 ? soon : null;

  // The road: the step just finished, the current one, three more, and the goal.
  const h = t.home;
  const full = hasAccess(user) || user.role === "ADMIN";
  const now = lessons.findIndex((l) => l.lesson.slug === next?.x?.lesson.slug);
  const first = Math.max(0, now - 1);
  const shown = lessons.slice(first, first + 5);
  const stops: Stop[] = shown.map(({ lesson, module }, i) => {
    const state = s.done.has(lessonKey(next!.course.slug, lesson.slug)) ? "done" : first + i === now ? "now" : module.free || full ? "later" : "paid";
    return {
      key: lesson.slug, title: lesson.title[locale], type: lesson.type, state,
      note: state === "now" ? h.now : state === "done" ? h.doneNote : state === "paid" ? t.paid : `${t.lesson.types[lesson.type]}, ${fill(h.minutes, { n: lesson.minutes })}`,
      href: state === "paid" ? `/${locale}/pricing` : state === "later" ? undefined : `/${locale}/learn/${next!.course.slug}/${lesson.slug}`,
    };
  });
  const rest = lessons.length - first - shown.length;
  if (stops.length) stops.push({ key: "goal", title: h.goal, note: rest > 0 ? fill(h.moreSteps, { n: rest }) : h.goalNote, type: "goal", state: "later" });

  // Offers: what the owner wrote, the real price, and a case that is still open.
  const story = catalog.cases.find((c) => !s.finished.includes(c.slug) && c.slug !== next?.course.slug);
  const { site } = catalog;
  // Berlanggan has its own prices, so none is promised here.
  const own = billingOf(site).provider !== "berlanggan";
  const offers: Offer[] = (site.promos ?? []).map((p, i) => ({ id: `promo-${i}`, color: p.color, title: p.title[locale], text: p.text[locale], button: p.button[locale], href: p.href.startsWith("/") ? `/${locale}${p.href}` : p.href }));
  if (!full) offers.push({ id: "price", color: "amber", title: h.priceTitle, text: h.priceText, button: t.practice.lockedCta, href: `/${locale}/pricing`, ...(own && { price: rupiah(site.price), before: site.priceBefore > site.price ? rupiah(site.priceBefore) : undefined }) });
  if (user.role === "ADMIN" && !offers.length) offers.push({ id: "owner", color: "forest", title: h.ownerTitle, text: h.ownerText, button: h.ownerButton, href: `/${locale}/admin/settings#promo` });
  if (story) offers.push({ id: "case", color: story.color, title: story.title[locale], text: h.caseText, button: h.caseButton, href: `/${locale}/cases/${story.slug}` });

  // A quiet reminder from a week before the end until a month after it.
  const end = user.role === "ADMIN" ? null : user.byLicense ? user.license?.expiresAt : user.premiumUntil;
  const left = end ? (end.getTime() - new Date().getTime()) / 86400_000 : Infinity;
  const p = t.pricing;

  const lines = [s.days.has(today) ? h.lines.active : h.lines.idle, fill(h.lines.level, { n: level.remaining, level: level.level + 1 })];
  if (closest[0]) lines.push(fill(h.lines.badge, { name: closest[0].title[locale], now: s.metrics[closest[0].metric], goal: closest[0].goal }));
  lines.push(...h.lines.tips);

  return (
    <div className="wrap pt-6 sm:pt-10">
      <Tour name="home" />
      <Coach look={ninjaOf(user)} title={fill(t.dash.hello, { name: user.name.split(" ")[0] })} rank={<Rank points={s.points} look={ninjaOf(user)} className="w-full max-w-72" />} lines={lines}>
        <NinjaCardButton id={user.id} className="link min-h-11">{t.ninja.card}</NinjaCardButton>
        <Link href={`/${locale}/welcome`} className="link flex min-h-11 items-center">{h.change}</Link>
      </Coach>
      {end && left < 7 && left > -30 && (
        <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-points bg-points-soft p-5">
          <div><h2 className="text-xl">{full ? fill(p.ending, { date: formatDay(end, locale) }) : p.ended}</h2><p className="font-medium">{p.endedBody}</p></div>
          <Button asChild><Link href={`/${locale}/${user.byLicense ? "settings#license" : "pricing"}`}>{p.renew}<ArrowRight aria-hidden="true" /></Link></Button>
        </section>
      )}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section data-tour="next" data-color={next?.course.color ?? "forest"} className="cover flex min-h-64 flex-col justify-between gap-8 rounded-lg p-6 sm:p-8">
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
                {!full && <Button asChild size="lg" className="bg-[#07100b] text-white hover:bg-[#26332b]"><Link href={`/${locale}/pricing`}>{t.practice.lockedCta}</Link></Button>}
              </div>
            </>
          )}
        </section>
        <section data-tour="week" className="panel flex flex-col justify-between gap-6 p-6">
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

      {talk && (
        <Link href={`/${locale}/webinars/${talk.slug}`} className="panel group mt-5 flex items-center gap-4 p-4 hover:border-primary sm:px-6">
          <Leaf start={talk.start} locale={locale} className="w-16 border shadow-none [&>:nth-child(2)]:text-2xl" />
          <span className="min-w-0 flex-1"><span className="block text-lg leading-snug font-bold group-hover:text-primary-text">{talk.title}</span><span className="block font-medium text-muted-foreground">{when(talk.start, locale)}, {clock(talk.start, locale)} {t.talks.zone}</span></span>
          {talk.phase === "live" ? <LiveBadge /> : <ArrowRight aria-hidden="true" className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />}
        </Link>
      )}

      {user.role !== "ADMIN" && <AboutAsk about={aboutOf(user.about)} look={ninjaOf(user)} />}

      {stops.length > 0 && <section data-tour="trail" className="panel mt-5 p-5 sm:p-6"><h2 className="mb-2 text-xl">{h.trail}</h2><Trail stops={stops} look={ninjaOf(user)} /></section>}

      <div className={`mt-5 grid gap-5 ${daily && offers.length ? "lg:grid-cols-2" : ""}`}>
        {offers.length > 0 && <Offers items={offers} />}
        {daily && (
          <section className="flex flex-col justify-between gap-6 rounded-lg border-2 border-points bg-points-soft p-6">
            <div><h2 className="text-xl">{t.dash.today}</h2><p className="mt-1 text-lg font-medium">{daily.title[locale]}</p></div>
            <Button asChild className="self-start"><Link href={`/${locale}/practice/${daily.id}`}>+{levelPoints[daily.level]} {t.points}<ArrowRight aria-hidden="true" /></Link></Button>
          </section>
        )}
      </div>

      <h2 className="mt-10 mb-4 text-2xl">{t.dash.menu}</h2>
      <TileGrid area="app" user={await navUser()} skip="dashboard" notes={{ courses: finished(catalog.courses), cases: finished(catalog.cases), practice: `${catalog.exercises.filter((e) => s.solved.has(e.id)).length} / ${catalog.exercises.length}` }} />

      <div className="mt-10">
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
