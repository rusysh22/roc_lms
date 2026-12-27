import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plot } from "@/components/plot";
import { ScrollBox } from "@/components/pager";
import { PageHead } from "@/components/ui";
import { answerName, askKeys, asks } from "@/content/about";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill } from "@/i18n/messages";
import { rupiah } from "@/lib/pricing";
import { getCatalog } from "@/server/catalog";
import { market, stages } from "@/server/insight";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const [m, catalog] = await Promise.all([market(), getCatalog()]);
  const i = cms[locale].insight;
  const tag = locale === "id" ? "id-ID" : "en-GB";
  const num = (n: number) => n.toLocaleString(tag, { maximumFractionDigits: 1 });
  const pct = (n: number, of: number) => (of ? n / of : 0).toLocaleString(tag, { style: "percent", maximumFractionDigits: 0 });
  const total = m.funnel.joined;
  const facts = [[i.learners, num(total)], [i.active, num(m.active)], [i.conversion, pct(m.funnel.paid, total)], [i.income, rupiah(m.money.sum)], [i.perBuyer, rupiah(m.money.buyers ? Math.round(m.money.sum / m.money.buyers) : 0)]];

  /** Bars compare people. The words beside them say how many of those have full access. */
  const Bars = ({ rows, of }: { rows: { key: string; name: string; n: number; paid?: number }[]; of: number }) => (
    <ul className="space-y-3">{rows.map((r) => <li key={r.key}>
      <p className="flex flex-wrap justify-between gap-x-3 font-semibold"><span>{r.name}</span><span className="tabular-nums">{num(r.n)} <span className="font-medium text-muted-foreground">({pct(r.n, of)})</span></span></p>
      <div aria-hidden="true" className="mt-1 h-2.5 rounded-xs bg-muted"><div className="anim-grow h-full rounded-r-sm bg-[var(--chart-0)]" style={{ width: `${of ? (r.n / of) * 100 : 0}%` }} /></div>
      {r.paid !== undefined && <p className="mt-0.5 text-sm text-muted-foreground">{fill(i.paidShare, { n: num(r.paid) })}</p>}
    </li>)}</ul>
  );
  const Card = ({ title, note, className, children }: { title: string; note?: string; className?: string; children: React.ReactNode }) => <section className={`panel min-w-0 p-5 ${className ?? ""}`}><h2 className="text-lg">{title}</h2>{note && <p className="text-sm text-muted-foreground">{note}</p>}<div className="mt-4">{children}</div></section>;
  const empty = <p className="text-muted-foreground">{i.empty}</p>;
  const cities = m.cities.reduce((n, x) => n + x.n, 0);
  return (
    <div className="wrap pt-6 sm:pt-10">
      <Link href={`/${locale}/admin/learners`} className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft aria-hidden="true" className="size-4.5" />{i.back}</Link>
      <div className="[&>header]:pt-2"><PageHead title={i.market} /></div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">{facts.map(([name, v]) => <div key={name} className="panel flex flex-col-reverse justify-end p-4 xl:p-5"><dt className="font-semibold text-muted-foreground">{name}</dt><dd className="text-xl font-bold whitespace-nowrap tabular-nums xl:text-2xl">{v}</dd></div>)}</dl>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={i.funnel}><Bars of={total} rows={stages.map((s) => ({ key: s, name: i.stages[s], n: m.funnel[s] }))} /></Card>
        <Card title={i.growth}><Plot type="column" plain title={i.growth} data={{ labels: m.joined.map((x) => new Date(`${x.month}-01`).toLocaleDateString(tag, { month: "short", timeZone: "UTC" })), series: [{ name: i.learners, values: m.joined.map((x) => x.n) }] }} /></Card>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {askKeys.map((k) => { const n = m.answers[k].reduce((sum, x) => sum + x.n, 0); return <Card key={k} title={asks[k].short[locale]} note={fill(i.answered, { n: num(n), total: num(total) })}>{n ? <Bars of={n} rows={m.answers[k].map((x) => ({ key: x.v, name: answerName(k, x.v)?.[locale] ?? x.v, n: x.n, paid: x.paid }))} /> : empty}</Card>; })}
        <Card title={i.city}>{cities ? <Bars of={cities} rows={m.cities.map((x) => ({ key: x.v, name: x.v, n: x.n, paid: x.paid }))} /> : empty}</Card>
        <Card title={i.start}>{m.starts.length ? <Bars of={total} rows={m.starts.map((x) => ({ key: x.v, name: catalog.anyCourse(x.v)?.title[locale] ?? x.v, n: x.n, paid: x.paid }))} /> : <p className="text-muted-foreground">{i.none}</p>}</Card>
        <Card title={i.method}><Bars of={total} rows={m.methods.map((x) => ({ key: x.v, name: i.methods[x.v as "google" | "email"], n: x.n, paid: x.paid }))} /></Card>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.4fr]">
        <Card title={i.hours} note={i.hoursHint}>{m.hours.some(Boolean) ? <Plot type="column" plain title={i.hours} data={{ labels: m.hours.map((_, h) => String(h)), series: [{ name: i.activity, values: m.hours }] }} /> : <p className="text-muted-foreground">{i.none}</p>}</Card>
        <Card title={i.hard}>{m.hard.length ? <ScrollBox className="-mx-5 -mb-5 border-t"><table className="w-full min-w-lg text-left"><thead className="sticky top-0 bg-surface-2 text-sm text-muted-foreground"><tr><th scope="col" className="px-5 py-2.5">{i.exercise}</th>{[i.triedBy, i.finishRate, i.avgTries, i.seenBy].map((x) => <th key={x} scope="col" className="px-3 py-2.5 text-right">{x}</th>)}</tr></thead>
          <tbody className="divide-y">{m.hard.map((x) => <tr key={x.id}><th scope="row" className="px-5 py-2.5 font-semibold"><Link href={`/${locale}/admin/exercises/${x.id}`} className="hover:underline">{catalog.anyExercise(x.id)?.title[locale] ?? x.id}</Link></th>{[num(x.tried), pct(x.solved, x.tried), num(x.tries), num(x.seen)].map((v, n) => <td key={n} className="px-3 text-right font-medium tabular-nums">{v}</td>)}</tr>)}</tbody></table></ScrollBox> : <p className="text-muted-foreground">{i.noData}</p>}</Card>
      </div>
    </div>
  );
}
