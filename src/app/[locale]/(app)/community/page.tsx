import { ArrowRight, Lock, MessagesSquare, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChannelIcon } from "@/components/channel-icon";
import { mascot, Ninja } from "@/components/ninja";
import { NinjaCardButton } from "@/components/ninja-card";
import { Leaf, LiveBadge } from "@/components/talks";
import { Button } from "@/components/ui";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { clock, when } from "@/lib/day";
import { channelNames } from "@/lib/talks";
import { cn } from "@/lib/cn";
import { addDays, jakartaDay } from "@/lib/progress";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { channelView, talksFor } from "@/server/talks";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = messages[(await params).locale as Locale]?.community;
  return { title: t?.title, description: t?.lead };
}
type Row = { id: string; name: string; avatar: string | null; points: number; last: Date };

export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale];
  const k = t.community;
  const [user, { site }, { next }] = [await getUser(), await getCatalog(), await talksFor(locale)];
  const since = new Date(`${addDays(jakartaDay(), -6)}T00:00:00+07:00`);
  // Everyone counts, but only learners on the leaderboard are shown.
  const [[{ active }], rows] = [
    await db().$queryRaw<{ active: number }[]>`SELECT COUNT(DISTINCT "userId")::int AS active FROM "PointEntry" WHERE "createdAt" >= ${since}`,
    await db().$queryRaw<Row[]>`
      SELECT u.id, u.name, u.avatar, SUM(p.points)::int AS points, MAX(p."createdAt") AS last
      FROM "PointEntry" p JOIN "User" u ON u.id = p."userId"
      WHERE p."createdAt" >= ${since} AND u."showOnLeaderboard"
      GROUP BY u.id HAVING SUM(p.points) > 0 ORDER BY points DESC, last LIMIT 12`,
  ];
  const crowd = [...rows].sort((a, b) => b.last.getTime() - a.last.getTime()).slice(0, 8);
  const channels = (site.community ?? []).map((c) => channelView(c, user, locale));
  const soon = next[0];
  return (
    <div className="wrap pt-6 pb-10 sm:pt-10">
      <section data-color="forest" className="cover night relative overflow-hidden rounded-lg px-5 pt-7 sm:px-10 sm:pt-10 lg:pb-10">
        <span aria-hidden="true" className="moon" />
        <div className="relative max-w-xl">
          <h1 className="text-3xl leading-tight text-balance sm:text-5xl">{k.title}</h1>
          <p className="mt-3 text-lg font-medium">{k.lead}</p>
          {active > 1 && <p className="mt-3 flex items-center gap-2.5 font-bold"><span aria-hidden="true" className="live-dot text-accent" />{fill(k.active, { n: active })}</p>}
        </div>
        <div className="crowd relative mt-8 h-20 sm:mt-10 lg:absolute lg:right-14 lg:bottom-0 lg:mt-0 lg:h-32">
          {crowd.length ? crowd.map((r, i) => <NinjaCardButton key={r.id} id={r.id} label={r.name} className={cn(i > 4 && "max-sm:hidden lg:hidden")}><Ninja look={ninjaOf(r)} bare className="w-full rounded-none" /></NinjaCardButton>) : <Ninja look={mascot} bare alive className="rounded-none" />}
        </div>
      </section>

      <section className="mt-9">
        <h2 className="mb-4 text-2xl">{k.channels}</h2>
        {channels.length ? (
          <ul className={cn("stagger grid gap-4", channels.length > 1 && "sm:grid-cols-2", channels.length > 2 && "xl:grid-cols-3")}>
            {channels.map((c, i) => {
              const body = (
                <>
                  <ChannelIcon kind={c.kind} className="absolute -right-7 -bottom-8 size-44 opacity-15 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6" />
                  <span className="flex items-center gap-3.5"><span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--cover)] shadow-lg"><ChannelIcon kind={c.kind} className="size-10" /></span><span className="text-lg font-bold">{channelNames[c.kind]}</span></span>
                  <span className="mt-5 text-2xl leading-tight font-bold">{c.name}</span>
                  {c.text && <span className="mt-1.5 max-w-sm font-medium">{c.text}</span>}
                  <span className="mt-auto flex items-center gap-2 pt-6 text-[1.0625rem] font-bold">{c.gate !== "open" && <Lock aria-hidden="true" className="size-4.5" />}{c.gate === "open" ? k.join[c.kind] : c.gate === "sign-in" ? k.signIn : k.premium}<ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1.5" /></span>
                </>
              );
              const look = { "data-channel": c.kind, className: "cover group relative flex h-full min-h-60 flex-col overflow-hidden rounded-lg p-6 transition-transform hover:-translate-y-1" };
              return <li key={i}>{c.gate === "open" ? <a href={c.href} target="_blank" rel="noopener noreferrer" {...look}>{body}</a> : <Link href={c.gate === "sign-in" ? `/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/community`)}` : `/${locale}/pricing`} {...look}>{body}</Link>}</li>;
            })}
          </ul>
        ) : <div className="panel flex flex-wrap items-center gap-4 p-6"><MessagesSquare aria-hidden="true" className="size-8 shrink-0 text-primary-text" /><p className="min-w-60 flex-1 text-lg font-medium">{k.empty}</p>{user?.role === "ADMIN" && <Button asChild><Link href={`/${locale}/admin/community`}><Plus aria-hidden="true" />{k.add}</Link></Button>}</div>}
      </section>

      <div className="mt-9 grid items-start gap-5 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-xl">{k.top}</h2><Link href={`/${locale}/leaderboard`} className="link inline-flex min-h-11 items-center">{k.board}</Link></div>
          {rows.length ? (
            <ol className="mt-1 divide-y">
              {rows.slice(0, 5).map((r, i) => <li key={r.id} className="flex items-center gap-3 py-2 tabular-nums"><span className="w-6 text-center font-bold text-muted-foreground">{i + 1}</span><NinjaCardButton id={r.id} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left font-semibold hover:text-primary-text"><Ninja look={ninjaOf(r)} className="size-10" /><span className="truncate">{r.name}</span></NinjaCardButton><span className="font-bold text-points">{r.points.toLocaleString(locale === "id" ? "id-ID" : "en-GB")} {t.points}</span></li>)}
            </ol>
          ) : <p className="mt-3 font-medium text-muted-foreground">{k.topNone}</p>}
        </section>
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-xl">{t.talks.next}</h2><Link href={`/${locale}/content`} className="link inline-flex min-h-11 items-center">{t.nav.content}</Link></div>
          {soon ? (
            <Link href={`/${locale}/content/${soon.slug}`} className="group mt-3 flex gap-4">
              <Leaf start={soon.start} locale={locale} className="self-start border shadow-none" />
              <span className="min-w-0"><span className="block text-xl leading-tight font-bold group-hover:text-primary-text">{soon.title}</span><span className="mt-1 block font-medium text-muted-foreground">{when(soon.start, locale)}, {clock(soon.start, locale)} {t.talks.zone}</span>{soon.phase === "live" && <span className="mt-2 block"><LiveBadge /></span>}</span>
            </Link>
          ) : <p className="mt-3 font-medium text-muted-foreground">{t.talks.noNext}</p>}
        </section>
      </div>
    </div>
  );
}
