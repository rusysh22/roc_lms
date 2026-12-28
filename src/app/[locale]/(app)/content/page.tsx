import { ArrowRight, MessagesSquare, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Countdown, Leaf, LiveBadge, TalkActions, TalkLibrary } from "@/components/talks";
import { Button, PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { clock, when } from "@/lib/day";
import { getCatalog } from "@/server/catalog";
import { talksFor } from "@/server/talks";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = messages[(await params).locale as Locale]?.talks;
  return { title: t?.title, description: t?.lead };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale];
  const k = t.talks;
  const [{ next: [first, ...later], videos }, user, { categories }] = [await talksFor(locale), await getUser(), await getCatalog()];
  return (
    <div className="wrap">
      <PageHead title={k.title} lead={k.lead}>{user?.role === "ADMIN" && <Button asChild variant="outline"><Link href={`/${locale}/admin/content`}><Plus aria-hidden="true" />{k.upload}</Link></Button>}</PageHead>
      {first ? (
        <section aria-labelledby="next" data-color={first.color} className="cover rounded-lg p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
            <div className="flex min-w-0 flex-1 basis-80 gap-4 sm:gap-6">
              <Leaf start={first.start} locale={locale} className="self-start" />
              <div className="min-w-0">
                <h2 id="next" className="text-2xl leading-tight text-balance sm:text-4xl">{first.title}</h2>
                <p className="mt-2 text-[1.0625rem] font-semibold">{when(first.start, locale)}, {clock(first.start, locale)} {k.zone}</p>
                {first.speaker && <p className="font-medium">{fill(k.with, { name: first.speaker })}{first.role && `, ${first.role}`}</p>}
              </div>
            </div>
            {first.phase === "live" ? <LiveBadge /> : <Countdown start={first.start} now={new Date().getTime()} />}
          </div>
          {first.summary && <p className="mt-5 max-w-2xl text-[1.0625rem]">{first.summary}</p>}
          <div className="mt-6"><TalkActions talk={first} detail /></div>
        </section>
      ) : null}
      {later.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-2xl">{k.later}</h2>
          <ul className="stagger grid gap-3 lg:grid-cols-2">
            {later.slice(0, 6).map((x) => (
              <li key={x.slug}><Link href={`/${locale}/content/${x.slug}`} className="panel group flex h-full items-center gap-4 p-4 hover:border-primary">
                <Leaf start={x.start} locale={locale} className="w-16 border shadow-none [&>:nth-child(2)]:text-2xl" />
                <span className="min-w-0 flex-1"><span className="block text-lg leading-snug font-bold group-hover:text-primary-text">{x.title}</span><span className="block font-medium text-muted-foreground">{clock(x.start, locale)} {k.zone}, {fill(k.length, { n: x.minutes })}</span></span>
                <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      <section className={first ? "mt-10" : ""}><h2 className={first ? "mb-4 text-2xl" : "sr-only"}>{k.videos}</h2><TalkLibrary items={videos} categories={categories.map((c) => ({ id: c.id, name: c.name[locale] }))} /></section>
      <Link href={`/${locale}/community`} className="group mt-10 mb-10 flex min-h-16 items-center gap-4 rounded-lg bg-primary-soft p-5 text-lg font-bold"><MessagesSquare aria-hidden="true" className="size-6 shrink-0 text-primary-text" /><span className="flex-1">{k.talkMore}</span><ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1" /></Link>
    </div>
  );
}
