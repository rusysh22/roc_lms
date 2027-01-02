import { ContactRound, Info, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { cn } from "@/lib/cn";
import { ranges, type Range } from "@/lib/traffic";
import { PageHead } from "../ui";

const tabs = { web: ["", UsersRound], leads: ["/leads", ContactRound], security: ["/security", ShieldCheck] } as const;
export type AnalyticsTab = keyof typeof tabs;
export const tagOf = (l: Locale) => (l === "id" ? "id-ID" : "en-GB");

/** Choices that are addresses, so the view can be shared and the back button works. */
export function Choices({ label, items, className }: { label: string; items: { href: string; on: boolean; label: React.ReactNode }[]; className?: string }) {
  return (
    <nav aria-label={label} className={cn("scroll-x flex max-w-full min-w-0 gap-1 overflow-x-auto rounded-md border border-border-strong bg-surface p-1", className)}>
      {items.map((x) => <Link key={x.href} href={x.href} scroll={false} aria-current={x.on ? "true" : undefined} className="flex min-h-9 flex-1 shrink-0 items-center justify-center gap-2 rounded-sm px-3 font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=true]:bg-foreground aria-[current=true]:text-background [&_svg]:size-4.5 [&_svg]:shrink-0">{x.label}</Link>)}
    </nav>
  );
}
export function AnalyticsHead({ locale, tab, children }: { locale: Locale; tab: AnalyticsTab; children?: React.ReactNode }) {
  const a = cms[locale].analytics;
  return (
    <>
      <PageHead title={cms[locale].nav.analytics}>{children}</PageHead>
      <Choices label={a.label} className="mb-5 max-sm:[&_a]:px-1.5 max-sm:[&_svg]:hidden sm:max-w-xl" items={(Object.keys(tabs) as AnalyticsTab[]).map((k) => { const [path, Icon] = tabs[k]; return { href: `/${locale}/admin/analytics${path}`, on: k === tab, label: <><Icon aria-hidden="true" />{a.tabs[k]}</> }; })} />
      {!process.env.AUTH_PROXY_IP_HEADER && <p className="mb-5 flex gap-2.5 rounded-md bg-info-soft p-3 font-medium text-info"><Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{a.noHeader}</p>}
    </>
  );
}
export const RangePick = ({ locale, range, path, more }: { locale: Locale; range: Range; path: string; more?: string }) => (
  <Choices label={cms[locale].analytics.range} items={ranges.map((r) => ({ href: `/${locale}/admin/analytics${path}?days=${r}${more ?? ""}`, on: r === range, label: cms[locale].analytics.ranges[r] }))} />
);
export const Card = ({ title, note, className, children }: { title: string; note?: string; className?: string; children: React.ReactNode }) => (
  <section className={cn("panel min-w-0 p-5", className)}><h2 className="text-lg">{title}</h2>{note && <p className="text-sm text-muted-foreground">{note}</p>}<div className="mt-4">{children}</div></section>
);
/** Days become weeks when there are too many for one chart. */
export function byWeek<T extends { day: string }>(days: T[], join: (list: T[]) => T): T[] {
  if (days.length <= 31) return days;
  const weeks: T[] = [];
  for (let end = days.length; end > 0; end -= 7) weeks.unshift(join(days.slice(Math.max(0, end - 7), end)));
  return weeks;
}
export const dayLabel = (day: string, l: Locale) => new Date(`${day}T00:00:00Z`).toLocaleDateString(tagOf(l), { day: "numeric", month: "short", timeZone: "UTC" });
