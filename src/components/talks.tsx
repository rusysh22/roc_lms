"use client";
import { ArrowRight, CalendarPlus, Eye, Heart, Lock, Play, Search, Video as Camera } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { NinjaLook } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { formatDay, part } from "@/lib/day";
import { until, type Gate } from "@/lib/talks";
import type { TalkView } from "@/server/talks";
import { likeTalk, seeTalk } from "@/server/talk-actions";
import { Combo, Segmented } from "./controls";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { Paged } from "./pager";
import { Badge, Button } from "./ui";
import { usePicture, Video } from "./video";
import { useViewer } from "./viewer";

export function Leaf({ start, locale, className }: { start: string; locale: Locale; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("leaf w-20 shrink-0 shadow-lg", className)}>
      <span className="py-1 text-sm">{part(start, locale, { month: "short" })}</span>
      <span className="pt-1.5 text-3xl leading-none tabular-nums">{part(start, locale, { day: "numeric" })}</span>
      <span className="pt-0.5 pb-2 text-sm font-semibold">{part(start, locale, { weekday: "short" })}</span>
    </span>
  );
}

/** Counts down in worksheet cells, then loads the page again when the session starts. */
export function Countdown({ start, now: first }: { start: string; now: number }) {
  const { t } = useLocale();
  const router = useRouter();
  const [now, setNow] = useState(first);
  useEffect(() => {
    const tick = () => { setNow(Date.now()); if (Date.now() >= Date.parse(start)) { clearInterval(timer); router.refresh(); } };
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, [start, router]);
  const left = until(start, now);
  return (
    <div>
      <p className="mb-2 font-semibold">{t.talks.starts}</p>
      <dl className="grid w-full max-w-72 grid-cols-3 overflow-hidden rounded-md border border-white/35 bg-black/25 text-center">
        {(["days", "hours", "minutes"] as const).map((k, i) => <div key={k} className={cn("flex flex-col-reverse px-2 py-3", i && "border-l border-white/35")}><dt className="text-sm font-medium">{t.talks.units[k]}</dt><dd key={left[k]} className="anim-rise text-3xl font-bold tabular-nums sm:text-4xl">{left[k]}</dd></div>)}
      </dl>
    </div>
  );
}

export function LiveBadge() {
  const { t } = useLocale();
  return <span className="inline-flex min-h-8 items-center gap-2 rounded-sm bg-[#c4301a] px-2.5 font-bold text-white"><span aria-hidden="true" className="live-dot" />{t.talks.live}</span>;
}

/** The way in when this visitor may not open something yet. */
export function GateLink({ gate, next, variant = "light", size = "lg", className }: { gate: Exclude<Gate, "open">; next: string; variant?: "light" | "primary"; size?: "md" | "lg"; className?: string }) {
  const { locale, t } = useLocale();
  return <Button asChild variant={variant} size={size} className={className}><Link href={gate === "sign-in" ? `/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/${next}`)}` : `/${locale}/pricing`}><Lock aria-hidden="true" />{gate === "sign-in" ? t.talks.signIn : t.talks.premium}</Link></Button>;
}

/** What to do with a scheduled session: join it, save the day, or get access first. */
export function TalkActions({ talk, detail, variant = "light" }: { talk: TalkView; detail?: boolean; variant?: "light" | "primary" }) {
  const { locale, t } = useLocale();
  const k = t.talks;
  const full = "max-sm:w-full";
  return (
    <div className="flex flex-wrap items-center gap-3">
      {talk.gate !== "open" ? <GateLink gate={talk.gate} next={`content/${talk.slug}`} variant={variant} className={full} />
        : talk.join ? <Button asChild size="lg" variant={variant} className={cn(full, talk.phase === "live" && "anim-beat")}><a href={talk.join} target="_blank" rel="noopener noreferrer"><Camera aria-hidden="true" />{k.join}</a></Button>
          : <p className="font-semibold">{k.noRoom}</p>}
      {talk.phase === "soon" && <Button asChild size="lg" variant={variant === "light" ? "ghost" : "outline"} className={cn(full, variant === "light" && "border border-white/60 hover:bg-white/15")}><a href={`/api/talks/${talk.slug}?locale=${locale}`} download><CalendarPlus aria-hidden="true" />{k.calendar}</a></Button>}
      {detail && <Link href={`/${locale}/content/${talk.slug}`} className="inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold hover:underline">{k.detail}<ArrowRight aria-hidden="true" className="size-4" /></Link>}
    </div>
  );
}

const count = (n: number, l: Locale) => new Intl.NumberFormat(l === "id" ? "id-ID" : "en-GB", { notation: n < 10_000 ? "standard" : "compact" }).format(n);
export function Views({ n, className }: { n: number; className?: string }) {
  const { locale, t } = useLocale();
  const text = fill(t.talks.views, { n: count(n, locale) });
  return <span title={text} className={cn("inline-flex items-center gap-1.5 tabular-nums", className)}><Eye aria-hidden="true" className="size-4.5" /><span aria-hidden="true">{count(n, locale)}</span><span className="sr-only">{text}</span></span>;
}
/** A heart with its number. Guests are asked to sign in, and a locked video only shows the number. */
export function Like({ talk, large }: { talk: Pick<TalkView, "slug" | "gate" | "likes" | "liked" | "title">; large?: boolean }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const [now, setNow] = useState({ likes: talk.likes, liked: talk.liked });
  const [pending, start] = useTransition();
  const user = useViewer();
  const press = () => {
    if (!user) return router.push(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/content/${talk.slug}`)}`);
    const [before, liked] = [now, !now.liked];
    setNow({ liked, likes: before.likes + (liked ? 1 : -1) });
    start(async () => {
      const r = await likeTalk(talk.slug, liked).catch(() => null);
      setNow(r ? { liked, likes: r.likes } : before);
      if (!r) toast("error", t.practice.failed);
    });
  };
  const heart = <Heart aria-hidden="true" className={cn(large ? "size-5.5" : "size-4.5", now.liked && "anim-burst fill-[#d3312b] text-[#d3312b]")} />;
  const text = fill(t.talks.likes, { n: count(now.likes, locale) });
  if (user && talk.gate !== "open") return <span title={text} className="inline-flex min-h-11 items-center gap-1.5 tabular-nums">{heart}{count(now.likes, locale)}</span>;
  return (
    <button type="button" aria-pressed={now.liked} aria-label={`${t.talks.like}: ${talk.title}, ${text}`} title={user ? t.talks.like : t.talks.likeFirst} disabled={pending} onClick={press}
      className={cn("relative z-1 inline-flex min-h-11 items-center gap-1.5 rounded-md tabular-nums", large ? "gap-2 border border-border-strong bg-surface px-4 text-base font-bold hover:border-foreground" : "-mr-2 px-2 hover:bg-muted hover:text-foreground")}>
      {heart}{count(now.likes, locale)}{large && <span>{t.talks.like.toLowerCase()}</span>}
    </button>
  );
}
/** The player of a content page. Pressing play counts as a view. */
export function TalkVideo({ talk }: { talk: TalkView }) {
  return <Video id={talk.video} title={talk.title} color={talk.color} poster={talk.thumb || undefined} onPlay={() => void seeTalk(talk.slug).catch(() => {})} />;
}

const bands = { green: "amber", blue: "amber", red: "ink", teal: "amber", forest: "green", amber: "red" } as Record<string, string>;
const gears: Record<string, string> = { webinar: "headset", sharing: "scroll", tips: "shuriken" };
/** The picture from YouTube, or our own cover with a ninja when there is none. The whole card opens the video, except the heart. */
export function TalkCard({ talk, as: Head = "h3" }: { talk: TalkView; as?: "h2" | "h3" }) {
  const { locale, t } = useLocale();
  const k = t.talks;
  const [shown, image] = usePicture(talk.thumb || undefined);
  const look = { ...mascot, band: bands[talk.color] ?? "green", gear: gears[talk.kind] ?? "shuriken" } as NinjaLook;
  const day = talk.start || talk.added;
  const link = <Link href={`/${locale}/content/${talk.slug}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-primary">{talk.title}</Link>;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border-strong bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-xl">
      <div data-color={talk.color} className="cover relative flex aspect-video overflow-hidden">
        {shown ? <Image {...image} src={talk.thumb} unoptimized fill className="object-cover transition-transform duration-300 group-hover:scale-104" /> : (
          <><Head className="max-w-[78%] p-4 text-xl leading-tight font-bold text-balance sm:p-5">{link}</Head><Ninja look={look} bare className="absolute -right-2 -bottom-3 size-30 rounded-none transition-transform duration-300 group-hover:-translate-y-2" /></>
        )}
        <span className="absolute bottom-3 left-3 flex size-11 items-center justify-center rounded-full bg-white text-[#0b2e1b] shadow-lg transition-transform group-hover:scale-110">{talk.gate === "open" ? <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" /> : <Lock aria-hidden="true" className="size-5" />}</span>
        {talk.minutes > 0 && <span className={cn("absolute bottom-3 rounded-sm bg-black/80 px-2 py-0.5 text-sm font-bold text-white", shown ? "right-3" : "left-17 bottom-5")}>{fill(k.length, { n: talk.minutes })}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4 pb-2 sm:px-5">
        {shown && <Head className="mb-0.5 line-clamp-2 text-lg leading-snug font-bold group-hover:text-primary-text">{link}</Head>}
        <p className="font-semibold">{talk.category}{talk.speaker && <span className="font-medium text-muted-foreground"> {fill(k.with, { name: talk.speaker }).replace(/^./, (c) => (talk.category ? c.toLowerCase() : c))}</span>}</p>
        {talk.summary && <p className="line-clamp-2 text-muted-foreground">{talk.summary}</p>}
        <div className="mt-auto flex min-h-11 flex-wrap items-center gap-x-4 pt-1 text-sm font-medium text-muted-foreground">
          {day && <span>{formatDay(new Date(day), locale)}</span>}{talk.who === "full" && talk.gate !== "open" && <Badge tone="wait" icon={Lock}>{t.paid}</Badge>}
          <span className="ml-auto flex items-center gap-3"><Views n={talk.views} /><Like talk={talk} /></span>
        </div>
      </div>
    </article>
  );
}

/** Every video in a grid, by category or by words. */
export function TalkLibrary({ items, categories }: { items: TalkView[]; categories: { id: string; name: string }[] }) {
  const { t } = useLocale();
  const k = t.talks;
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const kinds = categories.map((x) => ({ value: x.id, label: x.name, n: items.filter((i) => i.kind === x.id).length })).filter((x) => x.n);
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => (!kind || i.kind === kind) && `${i.title} ${i.summary} ${i.speaker} ${i.category}`.toLowerCase().includes(q));
  return (
    <>
      {items.length > 3 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <label className="relative min-w-56 flex-1"><span className="sr-only">{k.videos}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5 text-muted-foreground" /><input type="search" className="field pl-10" value={query} placeholder={k.search} onChange={(e) => setQuery(e.target.value)} /></label>
          {/* A few fit beside the search. More of them go into a list that can be searched. */}
          {kinds.length > 4 ? <Combo label={k.category} hideLabel value={kind} onChange={setKind} className="w-full sm:w-64" options={[{ value: "", label: k.all, note: String(items.length) }, ...kinds.map(({ n, ...x }) => ({ ...x, note: String(n) }))]} />
            : kinds.length > 1 && <Segmented label={k.category} value={kind} onChange={setKind} options={[{ value: "", label: k.all }, ...kinds]} />}
        </div>
      )}
      {found.length ? <Paged key={`${kind}${q}`} size={9} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{found.map((i) => <li key={i.slug}><TalkCard talk={i} /></li>)}</Paged> : <p className="panel p-8 text-center font-medium">{items.length ? k.none : k.empty}</p>}
    </>
  );
}
