"use client";
import { FileDown, Flame, IdCard, MessageCircle, Search, Snowflake, ThermometerSun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { type Heat, heatOf, leadHeats, leadQuery, leadSizes, leadStages, nextLeadSort, signalKeys, signals, type LeadFilters, type LeadStage, type Signal } from "@/lib/leads";
import { channelName } from "@/lib/traffic";
import { setLeadStage } from "@/server/cms-actions";
import { Combo, Segmented, Switch } from "../controls";
import { toast } from "../feedback";
import { ScrollBox } from "../pager";
import { Badge, Button } from "../ui";
import { Act, useCms } from "./fields";
import { SortHead, TablePager } from "./table";

export type LeadRow = { id: string; name: string; email: string; score: number; signs: Signal[]; stage: LeadStage; source: string; campaign: string; goal: string; last: string; joined: string; phone: string };
const looks = { hot: ["bad", Flame], warm: ["wait", ThermometerSun], cool: ["info", Snowflake] } as const satisfies Record<Heat, readonly [string, typeof Flame]>;

export function Leads({ rows, counts, total, pages, sources, filters: f }: { rows: LeadRow[]; counts: Record<LeadFilters["heat"], number>; total: number; pages: number; sources: string[]; filters: LeadFilters }) {
  const { c, locale } = useCms();
  const k = c.analytics.leads, names = c.analytics.web.names;
  const router = useRouter();
  const [loading, load] = useTransition();
  const [query, setQuery] = useState(f.q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (next: Partial<LeadFilters>) => {
    clearTimeout(timer.current);
    load(() => router.replace(`/${locale}/admin/analytics/leads${leadQuery({ ...f, q: query.trim(), page: 1, ...next })}`, { scroll: false }));
  };
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const sort = (key: LeadFilters["sort"]) => ({ dir: f.sort === key ? f.dir : null, onClick: () => go(nextLeadSort(f, key)) });
  const move = (r: LeadRow, stage: string) => load(async () => {
    const ok = await setLeadStage(r.id, stage).then(() => true, () => false);
    toast(ok ? "success" : "error", ok ? k.saved : c.editor.failed);
  });
  const filtered = f.q || f.stage !== "all" || f.source !== "all" || f.contact !== "any" || f.heat !== "all";
  return (
    <>
      <p className="mb-4 max-w-2xl text-muted-foreground">{k.hint}</p>
      <section className="panel grid gap-3 p-3">
        <div className="grid items-center gap-3 lg:grid-cols-[1fr_auto]">
          <label className="relative block"><span className="sr-only">{k.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" value={query} maxLength={100} placeholder={c.eg.personEmail} className="field pl-10" onKeyDown={(e) => e.key === "Enter" && go({})}
            onChange={(e) => { const q = e.target.value; setQuery(q); clearTimeout(timer.current); timer.current = setTimeout(() => go({ q: q.trim() }), 350); }} /></label>
          <Segmented label={k.heat} value={f.heat} onChange={(heat) => go({ heat })} options={leadHeats.map((v) => ({ value: v, label: <>{k.heats[v]}<span className="rounded-sm bg-current/12 px-1.5 text-sm tabular-nums">{num(counts[v])}</span></> }))} />
        </div>
        <div className="grid items-center gap-3 sm:grid-cols-2 xl:grid-cols-[14rem_14rem_1fr_auto]">
          <Combo hideLabel label={k.stage} value={f.stage} onChange={(stage) => go({ stage: stage as LeadFilters["stage"] })} options={(["all", ...leadStages] as const).map((v) => ({ value: v, label: k.stages[v] }))} />
          <Combo hideLabel label={k.source} value={f.source} onChange={(source) => go({ source })} options={[{ value: "all", label: k.anySource }, ...sources.map((s) => ({ value: s, label: channelName(s, names) }))]} />
          <Switch checked={f.contact === "yes"} onChange={(on) => go({ contact: on ? "yes" : "any" })} label={k.contactOnly} />
          <Button asChild variant="outline"><a href={`/api/cms/leads${leadQuery(f) ? `${leadQuery(f)}&` : "?"}locale=${locale}`} download title={k.exportHint}><FileDown aria-hidden="true" />{k.export}</a></Button>
        </div>
      </section>
      <p aria-live="polite" className="mt-5 mb-3 font-bold">{total ? fill(k.showing, { from: num((f.page - 1) * f.size + 1), to: num((f.page - 1) * f.size + rows.length), total: num(total) }) : filtered ? k.none : k.empty}</p>
      {rows.length > 0 && (
        <ScrollBox aria-busy={loading} className={cn("panel transition-opacity", loading && "opacity-60")}>
          <table className="w-full text-left max-lg:block">
            <thead className="sticky top-0 z-10 bg-surface-2 shadow-[0_1px_0_var(--border-strong)] max-lg:hidden">
              <tr>
                <th scope="col" className="px-4 font-bold text-muted-foreground">{k.columns.person}</th>
                <SortHead label={k.columns.score} {...sort("score")} />
                <th scope="col" className="px-3 font-bold text-muted-foreground">{k.columns.source}</th>
                <SortHead label={k.columns.last} className="w-36" {...sort("last")} />
                <th scope="col" className="w-48 px-3 font-bold text-muted-foreground">{k.columns.stage}</th>
                <th scope="col" className="w-26"><span className="sr-only">{k.open}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y max-lg:block">
              {rows.map((r) => {
                const heat = heatOf(r.score), [tone, Icon] = looks[heat];
                return (
                  <tr key={r.id} className="align-top hover:bg-surface-2 max-lg:grid max-lg:gap-2.5 max-lg:p-4">
                    <td className="min-w-0 lg:px-4 lg:py-3"><span className="block font-bold break-words">{r.name}</span><span className="block text-sm wrap-anywhere text-muted-foreground">{r.email}</span>{r.goal && <span className="block text-sm">{r.goal}</span>}</td>
                    <td className="lg:px-3 lg:py-3"><span className="flex flex-wrap items-center gap-2"><Badge tone={tone} icon={Icon}>{k.heats[heat]}</Badge><span className="text-sm font-semibold tabular-nums">{fill(k.points, { n: r.score })}</span></span>
                      {r.signs.length > 0 && <ul className="mt-1.5 text-sm text-muted-foreground">{r.signs.map((s) => <li key={s}>{k.signals[s]}</li>)}</ul>}</td>
                    <td className="lg:px-3 lg:py-3"><span className="block font-medium">{r.source ? channelName(r.source, names) : k.unknown}</span>{r.campaign && <span className="block text-sm wrap-anywhere text-muted-foreground">{r.campaign}</span>}</td>
                    <td className="font-medium lg:px-3 lg:py-3"><span className="text-sm text-muted-foreground lg:hidden">{k.columns.last}: </span>{r.last || k.never}</td>
                    <td className="lg:px-3 lg:py-2"><Combo hideLabel label={`${k.stage}: ${r.name}`} value={r.stage} onChange={(v) => move(r, v)} options={leadStages.map((v) => ({ value: v, label: k.stages[v] }))} /></td>
                    <td className="lg:py-2 lg:pr-3"><span className="flex lg:justify-end">
                      {r.phone ? <Act icon={MessageCircle} label={k.chat} name={r.name} href={`https://wa.me/${r.phone}?text=${encodeURIComponent(fill(k.hello, { name: r.name.split(" ")[0] }))}`} /> : <span title={k.closedContact} className="act opacity-35 [&_svg]:size-4.5"><MessageCircle aria-hidden="true" /><span className="sr-only">{k.closedContact}</span></span>}
                      <Act icon={IdCard} label={k.open} name={r.name} href={`/${locale}/admin/learners/${r.id}`} />
                    </span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollBox>
      )}
      {total > leadSizes[0] && <TablePager page={f.page} pages={pages} size={f.size} sizes={leadSizes} onPage={(page) => go({ page })} onSize={(size) => go({ size })} />}
      <section className="panel mt-5 p-5"><h2 className="text-lg">{k.how}</h2><dl className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">{signalKeys.map((s) => <div key={s} className="flex justify-between gap-3 border-b pb-2"><dt className="font-medium">{k.signals[s]}</dt><dd className="font-bold tabular-nums">{signals[s]}</dd></div>)}</dl></section>
    </>
  );
}
