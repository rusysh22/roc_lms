"use client";
import { ArrowRight, CalendarPlus, Lock, Play, Search, Video as Camera } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { NinjaLook } from "@/content/ninja";
import { talkKinds, type Locale, type TalkKind } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { formatDay, part } from "@/lib/day";
import { until, type Gate } from "@/lib/talks";
import type { TalkView } from "@/server/talks";
import { Segmented } from "./controls";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { Paged } from "./pager";
import { Badge, Button } from "./ui";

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
      {talk.gate !== "open" ? <GateLink gate={talk.gate} next={`webinars/${talk.slug}`} variant={variant} className={full} />
        : talk.join ? <Button asChild size="lg" variant={variant} className={cn(full, talk.phase === "live" && "anim-beat")}><a href={talk.join} target="_blank" rel="noopener noreferrer"><Camera aria-hidden="true" />{k.join}</a></Button>
          : <p className="font-semibold">{k.noRoom}</p>}
      {talk.phase === "soon" && <Button asChild size="lg" variant={variant === "light" ? "ghost" : "outline"} className={cn(full, variant === "light" && "border border-white/60 hover:bg-white/15")}><a href={`/api/talks/${talk.slug}?locale=${locale}`} download><CalendarPlus aria-hidden="true" />{k.calendar}</a></Button>}
      {detail && <Link href={`/${locale}/webinars/${talk.slug}`} className="inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold hover:underline">{k.detail}<ArrowRight aria-hidden="true" className="size-4" /></Link>}
    </div>
  );
}

const bands = { green: "amber", blue: "amber", red: "ink", teal: "amber", forest: "green", amber: "red" } as Record<string, string>;
const gears: Record<TalkKind, string> = { webinar: "headset", sharing: "scroll", tips: "shuriken" };
/** Our own cover, so no picture comes from YouTube. A ninja with the right gear says what kind of video it is. */
export function TalkCard({ talk, as: Head = "h3" }: { talk: TalkView; as?: "h2" | "h3" }) {
  const { locale, t } = useLocale();
  const k = t.talks;
  const look = { ...mascot, band: bands[talk.color] ?? "green", gear: gears[talk.kind] } as NinjaLook;
  return (
    <Link href={`/${locale}/webinars/${talk.slug}`} className="group flex h-full flex-col overflow-hidden rounded-lg border border-border-strong bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-xl">
      <span data-color={talk.color} className="cover relative flex aspect-video overflow-hidden p-4 sm:p-5">
        <Head className="relative z-1 max-w-[78%] text-xl leading-tight font-bold text-balance">{talk.title}</Head>
        <Ninja look={look} bare className="absolute -right-2 -bottom-3 size-30 rounded-none transition-transform duration-300 group-hover:-translate-y-2" />
        <span className="absolute bottom-4 left-4 flex items-center gap-2.5 font-bold sm:left-5"><span className="flex size-11 items-center justify-center rounded-full bg-white text-[#0b2e1b] transition-transform group-hover:scale-110">{talk.gate === "open" ? <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" /> : <Lock aria-hidden="true" className="size-5" />}</span>{fill(k.length, { n: talk.minutes })}</span>
      </span>
      <span className="flex flex-1 flex-col gap-1 p-4 sm:px-5">
        <span className="font-semibold">{k.kinds[talk.kind]}{talk.speaker && <span className="font-medium text-muted-foreground"> {fill(k.with, { name: talk.speaker }).replace(/^./, (c) => c.toLowerCase())}</span>}</span>
        {talk.summary && <span className="line-clamp-2 text-muted-foreground">{talk.summary}</span>}
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-sm font-medium text-muted-foreground">{talk.start && formatDay(new Date(talk.start), locale)}{talk.who === "full" && talk.gate !== "open" && <Badge tone="wait" icon={Lock}>{t.paid}</Badge>}</span>
      </span>
    </Link>
  );
}

/** Recordings and videos, by kind or by words. */
export function TalkLibrary({ items }: { items: TalkView[] }) {
  const { t } = useLocale();
  const k = t.talks;
  const [kind, setKind] = useState<TalkKind | "all">("all");
  const [query, setQuery] = useState("");
  const kinds = talkKinds.filter((x) => items.some((i) => i.kind === x));
  const q = query.trim().toLowerCase();
  const found = items.filter((i) => (kind === "all" || i.kind === kind) && `${i.title} ${i.summary} ${i.speaker}`.toLowerCase().includes(q));
  return (
    <>
      {items.length > 3 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <label className="relative min-w-56 flex-1"><span className="sr-only">{k.videos}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5 text-muted-foreground" /><input type="search" className="field pl-10" value={query} placeholder={k.search} onChange={(e) => setQuery(e.target.value)} /></label>
          {kinds.length > 1 && <Segmented label={k.videos} value={kind} onChange={setKind} options={[{ value: "all" as const, label: k.all }, ...kinds.map((x) => ({ value: x, label: k.kinds[x] }))]} />}
        </div>
      )}
      {found.length ? <Paged key={`${kind}${q}`} size={6} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{found.map((i) => <li key={i.slug}><TalkCard talk={i} /></li>)}</Paged> : <p className="panel p-8 text-center font-medium">{items.length ? k.none : k.empty}</p>}
    </>
  );
}
