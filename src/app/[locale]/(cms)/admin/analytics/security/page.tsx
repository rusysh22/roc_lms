import { Ban, CircleAlert, CircleCheck, CircleDashed, Crown, Eye, FileWarning, KeyRound, Radar, ShieldAlert, ShieldCheck, TriangleAlert, Webhook } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsHead, byWeek, Card, dayLabel, RangePick, tagOf } from "@/components/cms/analytics";
import { Jump } from "@/components/cms/jump";
import { ScrollBox } from "@/components/pager";
import { Plot } from "@/components/plot";
import { Badge } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/day";
import { type GuardKind, guardKinds } from "@/lib/guard";
import { readRange } from "@/lib/traffic";
import { security } from "@/server/guard";
import { mailReady } from "@/server/mail";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
const looks = {
  login: ["wait", KeyRound], limit: ["bad", Ban], ownerNew: ["bad", Crown], owner: ["ok", Crown], studio: ["wait", Eye], hook: ["bad", Webhook], file: ["wait", FileWarning], cert: ["wait", FileWarning], probe: ["off", Radar],
} as const satisfies Record<GuardKind, readonly [string, typeof Ban]>;
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const q = await searchParams;
  const range = readRange(q.days), kind = guardKinds.find((k) => k === q.kind) ?? "all";
  const d = await security(range, kind);
  const a = cms[locale].analytics, s = a.security;
  const num = (n: number) => n.toLocaleString(tagOf(locale));
  const level: "ok" | "wait" | "bad" = d.findings.at(0)?.level ?? "ok";
  const Sign = level === "ok" ? ShieldCheck : ShieldAlert;
  const chart = byWeek(d.days, (l) => ({ day: l[0].day, login: l.reduce((n, x) => n + x.login, 0), limit: l.reduce((n, x) => n + x.limit, 0) }));
  const checks: [keyof typeof s.checks, boolean][] = [["https", (process.env.BETTER_AUTH_URL ?? "").startsWith("https://")], ["header", Boolean(process.env.AUTH_PROXY_IP_HEADER)], ["mail", mailReady()], ["hook", Boolean(process.env.BERLANGGAN_WEBHOOK_SECRET)], ["owners", d.owners <= 3]];
  const target = (e: (typeof d.events)[number]) => (e.person ? <Link href={`/${locale}/admin/learners/${e.person.id}`} className="font-semibold hover:underline">{e.person.name}</Link> : (e.kind === "probe" ? s.doors[e.target] : e.kind === "limit" ? s.limits[e.target] : "") || "");
  const events = d.events.map((e) => ({ ...e, kind: e.kind as GuardKind }));
  return (
    <div className="wrap pb-10">
      <AnalyticsHead locale={locale} tab="security"><RangePick locale={locale} range={range} path="/security" /></AnalyticsHead>
      <section className="panel overflow-hidden" data-verdict={level}>
        <header className={cn("flex items-center gap-3 p-5", level === "ok" ? "bg-on-soft text-on-text" : level === "wait" ? "bg-points-soft text-points" : "bg-danger-soft text-danger")}>
          <Sign aria-hidden="true" className="size-9 shrink-0" /><div><h2 className="text-xl">{level === "ok" ? s.good : s[level]}</h2>{level === "ok" && <p className="font-medium">{s.goodHint}</p>}</div>
        </header>
        {d.findings.length > 0 && <ul className="divide-y">{d.findings.map((f) => <li key={f.key} className="flex gap-3 px-5 py-4">{f.level === "bad" ? <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-points" />}<div><p className="font-bold">{fill(s.findings[f.key][0], { n: num(f.n) })}</p><p className="text-muted-foreground">{s.findings[f.key][1]}</p></div></li>)}</ul>}
      </section>
      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{(["login", "limit", "studio", "probe"] as const).map((k) => <div key={k} className="panel flex flex-col-reverse justify-end p-4 xl:p-5"><dt className="font-semibold text-muted-foreground">{s.kinds[k]}</dt><dd className="text-xl font-bold tabular-nums xl:text-2xl">{num(d.totals[k])}</dd></div>)}</dl>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={s.daily}>{d.totals.login + d.totals.limit ? <Plot type="line" plain title={s.daily} data={{ labels: chart.map((x) => dayLabel(x.day, locale)), series: [{ name: s.kinds.login, values: chart.map((x) => x.login) }, { name: s.kinds.limit, values: chart.map((x) => x.limit) }] }} /> : <p className="text-muted-foreground">{a.empty}</p>}</Card>
        <Card title={s.sources} note={s.sourcesHint}>{d.sources.length ? <ul className="divide-y">{d.sources.map((x) => <li key={x.who} className="flex items-start justify-between gap-3 py-2.5 first:pt-0"><span className="min-w-0"><span className="mono block font-semibold">{x.net || s.unknownNet}</span><span className="block text-sm text-muted-foreground">{x.kinds.map((k) => s.kinds[k]).join(", ")}</span></span><span className="font-bold whitespace-nowrap tabular-nums">{fill(s.times, { n: num(x.n) })}</span></li>)}</ul> : <p className="text-muted-foreground">{s.noEvents}</p>}</Card>
        <Card title={s.shared} note={s.sharedHint}>{d.shared.length ? <ul className="divide-y">{d.shared.map((x) => <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5 first:pt-0"><Link href={`/${locale}/admin/learners/${x.id}`} className="font-semibold hover:underline">{x.name}</Link><span className="text-sm font-medium">{fill(s.places, { n: x.places, m: x.devices })}</span></li>)}</ul> : <p className="text-muted-foreground">{s.noShared}</p>}</Card>
        <Card title={s.setup}><ul className="divide-y">{checks.map(([k, on]) => <li key={k} className="flex items-center justify-between gap-3 py-2.5 first:pt-0"><span className="font-medium">{s.checks[k]}</span><Badge tone={on ? "ok" : "wait"} icon={on ? CircleCheck : CircleDashed}>{on ? s.ok : s.todo}</Badge></li>)}</ul></Card>
      </div>
      <Card title={s.log} note={s.logHint} className="mt-5">
        <div className="sm:max-w-xs"><Jump label={s.kind} value={kind} options={(["all", ...guardKinds] as const).map((k) => ({ value: k, label: k === "all" ? s.all : s.kinds[k], href: `/${locale}/admin/analytics/security?days=${range}${k === "all" ? "" : `&kind=${k}`}` }))} /></div>
        {events.length ? <ScrollBox className="-mx-5 mt-4 -mb-5 border-t"><table className="w-full min-w-3xl text-left"><thead className="sticky top-0 bg-surface-2 text-sm text-muted-foreground"><tr><th scope="col" className="px-5 py-2.5">{s.kind}</th><th scope="col" className="px-3">{s.target}</th><th scope="col" className="px-3">{s.from}</th><th scope="col" className="px-3">{s.when}</th><th scope="col" className="px-5 text-right"><span className="sr-only">{fill(s.times, { n: "" })}</span></th></tr></thead>
          <tbody className="divide-y">{events.map((e) => { const [tone, icon] = looks[e.kind]; return <tr key={e.id}><td className="px-5 py-2.5"><Badge tone={tone} icon={icon}>{s.kinds[e.kind]}</Badge></td><td className="px-3">{target(e)}</td><td className="px-3"><span className="mono block text-sm">{e.net || s.unknownNet}</span><span className="block text-sm text-muted-foreground">{e.device}</span></td><td className="px-3 whitespace-nowrap">{formatTime(e.lastAt, locale)}</td><td className="px-5 text-right font-bold whitespace-nowrap tabular-nums">{fill(s.times, { n: num(e.hits) })}</td></tr>; })}</tbody></table></ScrollBox> : <p className="mt-4 text-muted-foreground">{s.noEvents}</p>}
      </Card>
    </div>
  );
}
