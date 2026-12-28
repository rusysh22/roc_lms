import { Hourglass } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumb } from "@/components/crumb";
import { Countdown, GateLink, Leaf, LiveBadge, Like, TalkActions, TalkCard, TalkVideo, Views } from "@/components/talks";
import { Rich } from "@/components/ui";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { clock, formatDay, when } from "@/lib/day";
import { getCatalog } from "@/server/catalog";
import { oneTalk, talksFor, talkStats, talkView, type TalkView } from "@/server/talks";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const talk = await oneTalk(slug);
  return { title: talk?.title[locale as Locale], description: talk?.summary[locale as Locale] };
}
export default async function Page({ params }: Props) {
  const { slug, ...p } = await params;
  const locale = p.locale as Locale;
  const raw = await oneTalk(slug);
  if (!raw) notFound();
  const k = messages[locale].talks;
  const talk: TalkView = { ...talkView(raw, await getUser(), locale, (await getCatalog()).categories), ...(await talkStats())(slug) };
  const more = (await talksFor(locale)).videos.filter((v) => v.slug !== slug).sort((a, b) => Number(b.kind === talk.kind) - Number(a.kind === talk.kind)).slice(0, 3);
  const ahead = talk.phase === "soon" || talk.phase === "live";
  const facts = [talk.start && `${when(talk.start, locale)}, ${clock(talk.start, locale)} ${k.zone}`, talk.category, talk.minutes > 0 && fill(k.length, { n: talk.minutes }), !talk.start && talk.added && formatDay(new Date(talk.added), locale)].filter(Boolean) as string[];
  return (
    <div className="wrap max-w-5xl pt-6 pb-10 sm:pt-8">
      <Crumb href={`/${locale}/content`} label={k.back} />
      {talk.video ? <TalkVideo talk={talk} />
        : talk.phase === "soon" ? <div data-color={talk.color} className="cover flex flex-wrap items-center justify-between gap-8 rounded-lg p-6 sm:p-10"><Leaf start={talk.start} locale={locale} className="w-28 [&>:nth-child(2)]:text-5xl" /><Countdown start={talk.start} now={new Date().getTime()} /></div>
          : (
            <div data-color={talk.color} className="cover flex min-h-64 flex-col items-center justify-center gap-4 rounded-lg p-6 text-center sm:min-h-96">
              {talk.phase === "live" ? <LiveBadge /> : talk.gate !== "open" ? <GateLink gate={talk.gate} next={`content/${slug}`} /> : <><Hourglass aria-hidden="true" className="size-10" /><p className="text-2xl font-bold">{k.waiting}</p><p className="font-medium">{k.waitingText}</p></>}
            </div>
          )}
      <h1 className="mt-6 text-3xl leading-tight text-balance sm:text-4xl">{talk.title}</h1>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><p className="text-[1.0625rem] font-medium text-muted-foreground">{facts.join(", ")}</p>{talk.thumb && <div className="flex items-center gap-4"><Views n={talk.views} className="font-semibold" /><Like key={talk.likes} talk={talk} large /></div>}</div>
      {ahead && <div className="mt-5"><TalkActions talk={talk} variant="primary" /></div>}
      <div className="mt-8 grid items-start gap-6 md:grid-cols-[1.7fr_1fr]">
        <section>
          <h2 className="text-xl">{k.about}</h2>
          {(talk.about || talk.summary).split(/\n+/).map((line, i) => line && <Rich key={i} className="mt-3 text-[1.0625rem] leading-8" text={line} />)}
        </section>
        {talk.speaker && (
          <section className="panel p-5">
            <h2 className="text-xl">{k.speaker}</h2>
            <div className="mt-3 flex items-center gap-4">
              <span data-color={talk.color} aria-hidden="true" className="cover flex size-14 shrink-0 items-center justify-center rounded-md text-xl font-bold">{talk.speaker.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>
              <div className="min-w-0"><p className="text-lg leading-tight font-bold">{talk.speaker}</p>{talk.role && <p className="text-muted-foreground">{talk.role}</p>}</div>
            </div>
          </section>
        )}
      </div>
      {more.length > 0 && <section className="mt-10"><h2 className="mb-4 text-2xl">{k.more}</h2><ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{more.map((v) => <li key={v.slug}><TalkCard talk={v} /></li>)}</ul></section>}
    </div>
  );
}
