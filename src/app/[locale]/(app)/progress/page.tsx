import { Award, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Heatmap } from "@/components/heatmap";
import { ScrollBox } from "@/components/pager";
import { Bar, formatDay, PageHead } from "@/components/ui";
import { Medal } from "@/components/medal";
import { badges } from "@/content/badges";
import { crestOf } from "@/content/crests";
import { coursePath } from "@/components/course-path";
import { topicIds, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { jakartaDay, levelFor } from "@/lib/progress";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.progress.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await requireUser(locale, "/progress");
  const t = messages[locale];
  const p = t.progress;
  const catalog = await getCatalog();
  const exercises = catalog.exercises;
  const [s, earned, certificates] = await Promise.all([
    snapshot(user.id),
    db().userBadge.findMany({ where: { userId: user.id } }),
    db().certificate.findMany({ where: { userId: user.id }, orderBy: { issuedAt: "desc" } }),
  ]);
  const got = new Map(earned.map((b) => [b.badgeId, b.earnedAt]));
  const facts = [[p.total, s.points], [t.dash.level, levelFor(s.points).level], [p.solved, `${exercises.filter((e) => s.solved.has(e.id)).length} / ${exercises.length}`], [p.longest, `${s.streak.longest} ${p.days}`]];
  return (
    <div className="wrap">
      <PageHead title={p.title} />
      <dl className="panel grid grid-cols-2 sm:grid-cols-4">
        {facts.map(([label, value], i) => <div key={label} className={`p-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-sm:border-t" : ""} ${i === 2 ? "sm:border-l" : ""}`}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd></div>)}
      </dl>
      <section className="panel mt-5 p-5 sm:p-6"><h2 className="mb-4 text-lg">{p.activity}</h2><Heatmap days={s.days} today={jakartaDay()} locale={locale} /></section>
      <section className="mt-12">
        <h2 className="text-2xl">{p.crests}</h2>
        <ScrollBox className="panel mt-4"><ul className="grid grid-cols-2 gap-x-3 gap-y-6 p-5 sm:grid-cols-4 lg:grid-cols-6">
          {[...catalog.all].sort((a, b) => Number(s.finished.includes(b.slug)) - Number(s.finished.includes(a.slug))).map((c) => {
            const won = s.finished.includes(c.slug);
            const crest = crestOf(c);
            return <li key={c.slug}><Link href={coursePath(locale, c)} className="group flex flex-col items-center gap-2 rounded-md text-center"><Medal crest={crest} dim={!won} className="w-24" /><span className={`leading-tight ${won ? "font-bold" : "font-medium text-muted-foreground"} group-hover:underline`}>{crest.name[locale]}</span><span className="sr-only">{won ? t.courses.badgeWon : t.courses.badgeGoal}</span></Link></li>;
          })}
        </ul></ScrollBox>
      </section>
      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-14">
        <div className="space-y-12">
          <section>
            <h2 className="text-2xl">{p.topics}</h2>
            <ul className="mt-4 space-y-4">
              {topicIds.map((id) => {
                const list = exercises.filter((e) => e.topic === id);
                const n = list.filter((e) => s.solved.has(e.id)).length;
                return <li key={id}><p className="mb-1.5 flex justify-between"><span className="font-medium">{t.topics[id]}</span><span className="text-muted-foreground tabular-nums">{n} / {list.length}</span></p><Bar value={list.length ? n / list.length : 0} label={t.topics[id]} /></li>;
              })}
            </ul>
          </section>
          <section>
            <h2 className="text-2xl">{p.certificates}</h2>
            {certificates.length ? (
              <ul className="panel mt-4 divide-y">{certificates.map((c) => <li key={c.code} className="flex items-center justify-between gap-3 p-4"><div><p className="font-semibold">{catalog.anyCourse(c.courseSlug)?.title[locale] ?? c.courseSlug}</p><p className="text-sm text-muted-foreground">{formatDay(c.issuedAt, locale)}</p></div><Link href={`/${locale}/certificate/${c.code}`} className="link">{p.verify}</Link></li>)}</ul>
            ) : <p className="mt-2 text-muted-foreground">{p.noCertificates} <Link className="link" href={`/${locale}/courses`}>{p.goCourses}</Link></p>}
          </section>
        </div>
        <section>
          <h2 className="text-2xl">{p.badges}</h2>
          <ScrollBox className="panel mt-4"><ul className="grid sm:grid-cols-2">
            {badges.map((b) => {
              const when = got.get(b.id);
              return (
                <li key={b.id} className="-mb-px flex gap-4 border-b p-4 sm:odd:border-r">
                  <span className={`flex size-12 shrink-0 items-center justify-center rounded-md ${when ? "bg-points-soft text-points" : "bg-muted text-muted-foreground"}`}>{when ? <Award aria-hidden="true" className="size-6" /> : <Lock aria-hidden="true" className="size-5" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{b.title[locale]}</p>
                    <p className="text-sm text-muted-foreground">{b.about[locale]}</p>
                    {when ? <p className="mt-1 text-sm font-medium text-points">{p.earned} {formatDay(when, locale)}</p> : <Bar className="mt-2.5" value={s.metrics[b.metric] / b.goal} label={b.title[locale]} />}
                  </div>
                </li>
              );
            })}
          </ul></ScrollBox>
        </section>
      </div>
    </div>
  );
}
