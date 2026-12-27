import { ArrowLeft, Award, Check, Circle, Clock, Mail, MessageCircle, Plus, ShieldCheck, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccessSwitch } from "@/components/cms/lists";
import { NoteForm } from "@/components/cms/note-form";
import { Heatmap } from "@/components/heatmap";
import { Medal } from "@/components/medal";
import { Ninja } from "@/components/ninja";
import { Paged, ScrollBox } from "@/components/pager";
import { Rank } from "@/components/rank";
import { Plot } from "@/components/plot";
import { Badge, Bar, Button, formatDay } from "@/components/ui";
import { answerName, askKeys, asks } from "@/content/about";
import { badges } from "@/content/badges";
import { crestOf } from "@/content/crests";
import { ninjaOf } from "@/content/ninja";
import { lessonKey, lessonsOf, topicIds, type Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill, messages } from "@/i18n/messages";
import { hasAccess } from "@/lib/billing";
import { cn } from "@/lib/cn";
import { invoiceNo } from "@/lib/invoice";
import { rupiah } from "@/lib/pricing";
import { jakartaDay } from "@/lib/progress";
import { certData } from "@/server/certificate";
import { getCatalog } from "@/server/catalog";
import { learnerDetail, stages } from "@/server/insight";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
const Fact = ({ name, children, quiet }: { name: string; children: React.ReactNode; quiet?: boolean }) => <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5"><dt className="text-muted-foreground">{name}</dt><dd className={cn("text-right break-words", quiet ? "text-muted-foreground" : "font-semibold")}>{children}</dd></div>;
const Card = ({ title, note, className, children }: { title: string; note?: string; className?: string; children: React.ReactNode }) => <section className={cn("panel min-w-0 p-5", className)}><h2 className="text-lg">{title}</h2>{note && <p className="text-sm text-muted-foreground">{note}</p>}<div className="mt-3">{children}</div></section>;

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  await requireAdmin();
  const [d, catalog] = await Promise.all([learnerDetail(id), getCatalog()]);
  if (!d) notFound();
  const { user, s, about } = d;
  const [t, c] = [messages[locale], cms[locale]];
  const i = c.insight;
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const last = [...s.days.keys()].sort().at(-1);
  const full = hasAccess(user);
  const started = catalog.all.map((x) => { const list = lessonsOf(x); return { x, n: list.filter((y) => s.done.has(lessonKey(x.slug, y.lesson.slug))).length, all: list.length }; }).filter((x) => x.n > 0).sort((a, b) => b.n / b.all - a.n / a.all);
  const won = user.badges.map((b) => ({ ...b, course: b.badgeId.startsWith("course:") ? catalog.anyCourse(b.badgeId.slice(7)) : undefined, plain: badges.find((x) => x.id === b.badgeId) }));
  const facts: [string, string | number][] = [[i.facts.spent, rupiah(d.spent)], [i.facts.points, num(s.points)], [i.facts.solved, num(s.solved.size)], [i.facts.streak, s.streak.longest.toLocaleString(locale === "id" ? "id-ID" : "en-GB", { style: "unit", unit: "day", unitDisplay: "long" })], [i.facts.days, num(s.days.size)], [i.facts.tries, num(d.tries)], [i.facts.hints, num(d.hints)], [i.facts.solutions, num(d.solutions)]];
  return (
    <div className="wrap pt-6 sm:pt-10">
      <Link href={`/${locale}/admin/learners`} className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft aria-hidden="true" className="size-4.5" />{i.back}</Link>
      <header className="panel mt-2 overflow-clip">
        <div className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <Ninja look={ninjaOf(user)} alive className="size-24 rounded-lg" />
          <div className="min-w-0 flex-1 basis-60">
            <h1 className="text-3xl leading-tight break-words">{user.name}</h1>
            <p className="font-medium break-all text-muted-foreground">{user.email}</p>
            <Rank points={s.points} look={ninjaOf(user)} className="mt-2 w-full max-w-72" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline"><a href={`mailto:${user.email}`}><Mail aria-hidden="true" />{i.email}</a></Button>
            {about.contact && about.phone && <Button asChild><a href={`https://wa.me/${about.phone}`} target="_blank" rel="noopener"><MessageCircle aria-hidden="true" />{i.chat}</a></Button>}
          </div>
        </div>
        {user.role !== "ADMIN" && <ol aria-label={i.stage} className="grid border-t sm:grid-cols-5">
          {stages.map((x) => { const on = d.reached[x]; const Icon = on ? Check : Circle; return <li key={x} className={cn("flex min-h-12 items-center gap-2 px-4 font-semibold max-sm:not-last:border-b sm:not-last:border-r", on ? "bg-on-soft text-on-text" : "text-muted-foreground")}><Icon aria-hidden="true" className="size-4.5 shrink-0" />{i.stages[x]}<span className="sr-only">{on ? t.done : i.notYet}</span></li>; })}
        </ol>}
      </header>

      {/* One sheet instead of eight small boxes, so a long amount or a long name always stays on one line. */}
      <dl className="panel mt-5 grid gap-px overflow-clip bg-border sm:grid-cols-2 lg:grid-cols-4">{facts.map(([name, v]) => <div key={name} className="flex min-h-13 items-center justify-between gap-3 bg-surface px-4 whitespace-nowrap"><dt className="font-medium text-muted-foreground">{name}</dt><dd className="font-bold tabular-nums">{v}</dd></div>)}</dl>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[22rem_1fr]">
        <div className="grid min-w-0 gap-5">
          <Card title={i.profile}><dl className="divide-y">
            {askKeys.map((k) => <Fact key={k} name={asks[k].short[locale]} quiet={!about[k]}>{about[k] ? answerName(k, about[k])?.[locale] : i.noAnswer}</Fact>)}
            <Fact name={i.city} quiet={!about.city}>{about.city ?? i.noAnswer}</Fact>
            <Fact name={i.phone} quiet={!about.phone}>{about.phone ? `+${about.phone}` : i.noConsent}</Fact>
            <Fact name={i.joined}>{formatDay(user.createdAt, locale)}</Fact>
            <Fact name={i.last}>{last ? formatDay(new Date(last), locale) : c.learners.never}</Fact>
            <Fact name={i.start} quiet={!user.startCourse}>{(user.startCourse && catalog.anyCourse(user.startCourse)?.title[locale]) || i.none}</Fact>
            <Fact name={i.method}>{i.methods[d.google ? "google" : "email"]}</Fact>
            <Fact name="Email">{user.emailVerified ? i.verified : i.unverified}</Fact>
            <Fact name={i.devices} quiet={!d.devices.length}>{d.devices.length ? d.devices.map(([name]) => <span key={name} className="block">{name}</span>) : i.none}</Fact>
          </dl></Card>
          <Card title={i.access}>
            {user.role === "ADMIN" ? <Badge tone="info" icon={ShieldCheck}>{t.ninja.owner}</Badge> : <div className="flex flex-wrap items-center gap-x-3"><AccessSwitch id={user.id} name={user.name} on={full} /><span className="font-semibold">{full ? (user.premiumUntil ? fill(t.pricing.until, { date: formatDay(user.premiumUntil, locale) }) : i.forever) : t.settings.freeAccess}</span></div>}
            {user.license && <p className="mt-2 border-t pt-3 font-medium">{i.license}: <b>{user.license.status}</b>{user.license.expiresAt && <span className="block text-sm text-muted-foreground">{fill(i.licenseUntil, { date: formatDay(user.license.expiresAt, locale) })}</span>}</p>}
            {user.orders.length ? <Paged size={5} className="mt-3 divide-y border-t">{user.orders.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-bold">{rupiah(x.amount)}</span><span className="text-sm text-muted-foreground"><Link href={`/${locale}/admin/orders/${x.id}`} className="link mono">{invoiceNo(x)}</Link>, {formatDay(x.createdAt, locale)}</span></span><Badge tone={x.status === "PAID" ? "ok" : x.status === "PENDING" ? "wait" : "bad"} icon={x.status === "PAID" ? Check : x.status === "PENDING" ? Clock : X}>{t.order.status[x.status]}</Badge></li>)}</Paged> : <p className="mt-3 border-t pt-3 text-muted-foreground">{i.noOrders}</p>}
          </Card>
          {user.role !== "ADMIN" && <Button asChild variant="outline"><Link href={`/${locale}/admin/orders/new?learner=${user.id}`}><Plus aria-hidden="true" />{c.orders.add}</Link></Button>}
          <NoteForm id={user.id} note={user.ownerNote} />
        </div>

        <div className="grid min-w-0 gap-5">
          <Card title={i.activity}><Heatmap days={s.days} today={jakartaDay()} locale={locale} /></Card>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card title={i.hours} note={i.hoursHint}>{d.hours.some(Boolean) ? <Plot type="column" plain title={i.hours} data={{ labels: d.hours.map((_, h) => String(h)), series: [{ name: i.activity, values: d.hours }] }} /> : <p className="text-muted-foreground">{i.none}</p>}</Card>
            <Card title={i.topics}><ul className="space-y-3">{topicIds.map((x) => { const list = catalog.exercises.filter((e) => e.topic === x); const n = list.filter((e) => s.solved.has(e.id)).length; return <li key={x}><p className="mb-1 flex justify-between font-medium"><span>{t.topics[x]}</span><span className="text-muted-foreground tabular-nums">{n} / {list.length}</span></p><Bar value={list.length ? n / list.length : 0} label={t.topics[x]} /></li>; })}</ul></Card>
            <Card title={i.courses}>{started.length ? <ScrollBox className="-mx-5 -mb-5 border-t"><ul className="divide-y px-5">{started.map(({ x, n, all }) => <li key={x.slug} className="py-3"><p className="mb-1.5 flex justify-between gap-3 font-semibold"><span>{x.title[locale]}</span><span className="tabular-nums">{n} / {all}</span></p><Bar value={n / all} label={x.title[locale]} /></li>)}</ul></ScrollBox> : <p className="text-muted-foreground">{i.noCourses}</p>}</Card>
            <Card title={i.hard}>{d.hard.length ? <ul className="divide-y">{d.hard.map((p) => <li key={p.exerciseId} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span className="min-w-0"><span className="block font-semibold">{catalog.anyExercise(p.exerciseId)?.title[locale] ?? p.exerciseId}</span><span className="text-sm text-muted-foreground">{fill(i.hardNote, { tries: p.attempts, hints: p.hintsOpened })}{p.solutionSeen && `, ${i.seen.toLowerCase()}`}</span></span><Badge tone={p.solvedAt ? "ok" : "wait"} icon={p.solvedAt ? Check : Clock}>{p.solvedAt ? i.solved : i.unsolved}</Badge></li>)}</ul> : <p className="text-muted-foreground">{i.noHard}</p>}</Card>
          </div>
          <Card title={i.badges}>{won.length ? <ul className="flex flex-wrap gap-3">{won.map((b) => b.course ? <li key={b.badgeId} title={formatDay(b.earnedAt, locale)} className="w-24 text-center text-sm font-semibold"><Medal crest={crestOf(b.course)} className="mx-auto w-18" />{crestOf(b.course).name[locale]}</li> : b.plain && <li key={b.badgeId} title={formatDay(b.earnedAt, locale)} className="flex h-fit min-h-11 items-center gap-2 rounded-md bg-points-soft px-3 font-semibold"><Award aria-hidden="true" className="size-5 text-points" />{b.plain.title[locale]}</li>)}</ul> : <p className="text-muted-foreground">{i.none}</p>}</Card>
          <Card title={i.certificates}>{user.certificates.length ? <ul className="divide-y">{user.certificates.map((x) => <li key={x.code} className="flex justify-between gap-3 py-2.5"><Link href={`/${locale}/certificate/${x.code}`} className={x.revokedAt ? "link line-through" : "link"}>{certData(x, catalog).title[locale]}</Link><span className="text-muted-foreground">{formatDay(x.issuedAt, locale)}</span></li>)}</ul> : <p className="text-muted-foreground">{i.none}</p>}</Card>
        </div>
      </div>
    </div>
  );
}
