import type { Metadata } from "next";
import { AnalyticsHead, byWeek, Card, dayLabel, RangePick, tagOf } from "@/components/cms/analytics";
import { CampaignMaker } from "@/components/cms/campaign";
import { ScrollBox } from "@/components/pager";
import { Plot } from "@/components/plot";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill } from "@/i18n/messages";
import { rupiah } from "@/lib/pricing";
import { channelName, readRange } from "@/lib/traffic";
import { getCatalog } from "@/server/catalog";
import { traffic, webSteps } from "@/server/traffic";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const range = readRange((await searchParams).days);
  const [d, catalog] = await Promise.all([traffic(range), getCatalog()]);
  const a = cms[locale].analytics, w = a.web;
  const num = (n: number) => n.toLocaleString(tagOf(locale));
  const pct = (n: number, of: number) => (of ? n / of : 0).toLocaleString(tagOf(locale), { style: "percent", maximumFractionDigits: n / (of || 1) < 0.1 ? 1 : 0 });
  const change = (now: number, past: number) => (!past ? (now ? w.fresh : w.same) : now === past ? w.same : fill(now > past ? w.up : w.down, { n: pct(Math.abs(now - past), past) }));
  const facts = [[w.steps.visitors, num(d.now.visitors), change(d.now.visitors, d.past.visitors)], [w.views, num(d.now.views), change(d.now.views, d.past.views)], [w.steps.joined, num(d.now.joined), change(d.now.joined, d.past.joined)], [w.income, rupiah(d.now.income), change(d.now.income, d.past.income)]];
  const chart = byWeek(d.days, (l) => ({ day: l[0].day, n: l.reduce((n, x) => n + x.n, 0) }));
  const pageName = (path: string) => { const [, section, slug] = path.split("/"); const base = w.pageNames[`/${section}`] ?? path; return slug ? `${base}: ${catalog.anyCourse(slug)?.title[locale] ?? catalog.talks.find((t) => t.slug === slug)?.title[locale] ?? catalog.anyExercise(slug)?.title[locale] ?? slug.toUpperCase()}` : base; };
  const empty = <p className="text-muted-foreground">{a.empty}</p>;
  const Bars = ({ rows, of }: { rows: { key: string; name: string; n: number }[]; of: number }) => (
    <ul className="space-y-3">{rows.map((r) => <li key={r.key}>
      <p className="flex flex-wrap justify-between gap-x-3 font-semibold"><span className="min-w-0 wrap-anywhere">{r.name}</span><span className="tabular-nums">{num(r.n)} <span className="font-medium text-muted-foreground">({pct(r.n, of)})</span></span></p>
      <div aria-hidden="true" className="mt-1 h-2.5 rounded-xs bg-muted"><div className="anim-grow h-full rounded-r-sm bg-[var(--chart-0)]" style={{ width: `${Math.min(100, of ? (r.n / of) * 100 : 0)}%` }} /></div>
    </li>)}</ul>
  );
  const Head = ({ first, rest }: { first: string[]; rest: string[] }) => <thead className="sticky top-0 bg-surface-2 text-sm text-muted-foreground"><tr>{first.map((x, n) => <th key={x} scope="col" className={n ? "px-3 py-2.5" : "px-5 py-2.5"}>{x}</th>)}{rest.map((x) => <th key={x} scope="col" className="px-3 py-2.5 text-right last:pr-5">{x}</th>)}</tr></thead>;
  const Cells = ({ values }: { values: string[] }) => values.map((v, n) => <td key={n} className="px-3 text-right font-medium whitespace-nowrap tabular-nums last:pr-5">{v}</td>);
  const views = d.pages.reduce((n, p) => n + p.n, 0);
  return (
    <div className="wrap pb-10">
      <AnalyticsHead locale={locale} tab="web"><RangePick locale={locale} range={range} path="" /></AnalyticsHead>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{facts.map(([name, v, note]) => <div key={name} className="panel p-4 xl:p-5"><dt className="font-semibold text-muted-foreground">{name}</dt><dd><span className="block text-xl font-bold tabular-nums xl:text-2xl">{v}</span><span className="block text-sm leading-snug text-muted-foreground">{note}</span></dd></div>)}</dl>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={w.daily}>{d.now.visitors ? <Plot type="line" plain title={w.daily} data={{ labels: chart.map((x) => dayLabel(x.day, locale)), series: [{ name: w.steps.visitors, values: chart.map((x) => x.n) }] }} /> : empty}</Card>
        <Card title={w.journey} note={w.journeyHint}><Bars of={d.now.visitors} rows={webSteps.map((s) => ({ key: s, name: w.steps[s], n: d.now[s] }))} /></Card>
      </div>
      <Card title={w.sources} note={w.sourcesHint} className="mt-5">{d.sources.length ? <ScrollBox className="-mx-5 -mb-5 border-t"><table className="w-full min-w-3xl text-left"><Head first={[w.source]} rest={[w.steps.visitors, w.steps.tried, w.steps.pricing, w.steps.joined, w.steps.paid, w.income]} />
        <tbody className="divide-y">{d.sources.map((s) => <tr key={s.source}><th scope="row" className="px-5 py-2.5 font-semibold">{channelName(s.source, w.names)}</th><Cells values={[num(s.visitors), num(s.tried), num(s.pricing), num(s.joined), num(s.paid), rupiah(s.income)]} /></tr>)}</tbody></table></ScrollBox> : empty}</Card>
      <Card title={w.campaigns} note={w.campaignsHint} className="mt-5">{d.campaigns.length ? <ScrollBox className="-mx-5 -mb-5 border-t"><table className="w-full min-w-3xl text-left"><Head first={[w.campaign, w.source, w.kind]} rest={[w.steps.visitors, w.steps.joined, w.steps.paid, w.income]} />
        <tbody className="divide-y">{d.campaigns.map((s) => <tr key={`${s.campaign} ${s.source} ${s.medium}`}><th scope="row" className="px-5 py-2.5 font-semibold wrap-anywhere">{s.campaign}</th><td className="px-3">{channelName(s.source, w.names)}</td><td className="px-3">{(w.kinds as Record<string, string>)[s.medium] ?? s.medium}</td><Cells values={[num(s.visitors), num(s.joined), num(s.paid), rupiah(s.income)]} /></tr>)}</tbody></table></ScrollBox> : <p className="text-muted-foreground">{w.noCampaigns}</p>}</Card>
      <div className="mt-5"><CampaignMaker base={new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3400").origin} /></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title={w.pages}>{d.pages.length ? <Bars of={views} rows={d.pages.map((p) => ({ key: p.path, name: pageName(p.path), n: p.n }))} /> : empty}</Card>
        <Card title={w.devices}>{d.devices.length ? <Bars of={d.now.visitors} rows={d.devices.map((x) => ({ key: x.device, name: w.deviceNames[x.device] ?? x.device, n: x.n }))} /> : empty}</Card>
      </div>
    </div>
  );
}
