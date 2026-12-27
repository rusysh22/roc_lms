"use client";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Clock, KeyRound, Lock, RotateCcw, Search, ShieldCheck, Trophy, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { NinjaLook } from "@/content/ninja";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { activities, filterQuery, nextSort, readFilters, sizes, sorts, statuses, type LearnerFilters, type LearnerStatus } from "@/lib/learner-filters";
import { setAccessMany } from "@/server/cms-actions";
import { Combo, Segmented } from "../controls";
import { ask, toast } from "../feedback";
import { Ninja } from "../ninja";
import { NinjaCardButton } from "../ninja-card";
import { Flow } from "../flow";
import { ScrollBox } from "../pager";
import { Badge, Button } from "../ui";
import { useCms } from "./fields";
import { AccessSwitch } from "./lists";

export type LearnerRow = { id: string; name: string; email: string; owner: boolean; paid: boolean; until?: string; waiting: boolean; look: NinjaLook; points: number; level: number; last: string; joined: string };
const box = "size-5 shrink-0 cursor-pointer accent-primary";
const tick = "flex size-11 cursor-pointer items-center justify-center";

export function Learners({ rows, counts, total, pages, filters: f }: { rows: LearnerRow[]; counts: Record<LearnerStatus, number>; total: number; pages: number; filters: LearnerFilters }) {
  const { c, t, locale } = useCms();
  const l = c.learners;
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const router = useRouter();
  const [loading, load] = useTransition();
  const [saving, save] = useTransition();
  const [query, setQuery] = useState(f.q);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [everyone, setEveryone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const clear = () => { setPicked(new Set()); setEveryone(false); };
  const go = (next: Partial<LearnerFilters>) => {
    clearTimeout(timer.current);
    // Another filter means other people, so an old selection must not linger unseen.
    if ("q" in next || "status" in next || "activity" in next) clear();
    load(() => router.replace(`/${locale}/admin/learners${filterQuery({ ...f, q: query.trim(), page: 1, ...next })}`, { scroll: false }));
  };
  const type = (text: string) => {
    setQuery(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go({ q: text.trim() }), 350);
  };
  const reset = () => { setQuery(""); go({ ...readFilters({}), sort: f.sort, dir: f.dir, size: f.size }); };

  const here = rows.filter((r) => !r.owner).map((r) => r.id);
  const reachable = f.status === "all" ? total - counts.owner : f.status === "owner" ? 0 : total;
  const allHere = here.length > 0 && here.every((id) => everyone || picked.has(id));
  const amount = everyone ? reachable : picked.size;
  const toggle = (ids: string[], on: boolean) => {
    // Unticking one person after choosing everyone leaves the rest of this page ticked.
    const next = new Set(everyone ? here : picked);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setEveryone(false);
    setPicked(next);
  };
  const apply = async (on: boolean) => {
    if (!(await ask({ title: fill(on ? l.grantMany : l.revokeMany, { n: num(amount) }), body: on ? l.grantBody : l.revokeBody, yes: on ? l.grant : l.revoke, danger: !on }))) return;
    save(async () => {
      const n = await setAccessMany(everyone ? { filters: f } : { ids: [...picked] }, on).catch(() => null);
      if (n === null) return toast("error", c.editor.failed);
      toast(n ? "success" : "warning", n ? fill(on ? l.grantedMany : l.revokedMany, { n: num(n) }) : l.unchanged);
      clear();
    });
  };

  const head = (sort: LearnerFilters["sort"], className?: string) => {
    const Icon = f.sort !== sort ? ChevronsUpDown : f.dir === "asc" ? ArrowUp : ArrowDown;
    return (
      <th scope="col" aria-sort={f.sort === sort ? (f.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("p-0", className)}>
        <button type="button" onClick={() => go(nextSort(f, sort))} className={cn("flex min-h-12 w-full items-center gap-1.5 px-3 font-bold hover:text-primary-text", f.sort === sort ? "text-primary-text" : "text-muted-foreground")}>{l.columns[sort]}<Icon aria-hidden="true" className="size-4 shrink-0" /></button>
      </th>
    );
  };

  return (
    <>
      <section aria-label={l.filter} className="panel grid items-center gap-3 p-3 md:grid-cols-[1fr_17rem]">
        <label className="relative block"><span className="sr-only">{l.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" value={query} maxLength={100} placeholder={l.search} onChange={(e) => type(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go({})} className="field pl-10" /></label>
        <Combo hideLabel label={l.activity} value={f.activity} onChange={(v) => go({ activity: v as LearnerFilters["activity"] })} options={activities.map((a) => ({ value: a, label: l.activities[a] }))} />
        <Segmented label={l.status} value={f.status} onChange={(status) => go({ status })} className="md:col-span-2 md:justify-self-start" options={statuses.map((s) => ({ value: s, label: <>{l.statuses[s]}<span className="rounded-sm bg-current/12 px-1.5 text-sm tabular-nums">{num(counts[s])}</span></> }))} />
        <Combo hideLabel className="lg:hidden" label={l.sort} value={`${f.sort}-${f.dir}`} onChange={(v) => { const [sort, dir] = v.split("-"); go({ ...readFilters({ sort, dir }), q: query.trim(), status: f.status, activity: f.activity, size: f.size }); }} options={sorts.flatMap((s) => (s === "name" ? ["asc", "desc"] as const : ["desc", "asc"] as const).map((d) => ({ value: `${s}-${d}`, label: l.orders[s][d] })))} />
      </section>

      <div className="mt-5 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p aria-live="polite" className="font-bold">{total ? fill(l.showing, { from: num((f.page - 1) * f.size + 1), to: num((f.page - 1) * f.size + rows.length), total: num(total) }) : l.none}</p>
        {(f.q || f.status !== "all" || f.activity !== "any") && <Button variant="ghost" onClick={reset}><RotateCcw aria-hidden="true" />{l.reset}</Button>}
      </div>

      {rows.length > 0 && (
        <ScrollBox aria-busy={loading} className={cn("panel transition-opacity", loading && "opacity-60")}>
          <table className="w-full text-left max-lg:block">
            <thead className="sticky top-0 z-10 bg-surface-2 shadow-[0_1px_0_var(--border-strong)] max-lg:block">
              <tr className="max-lg:flex max-lg:items-center">
                <th scope="col" className="w-14 p-0 pl-2"><label className={tick}><input type="checkbox" checked={allHere} disabled={!here.length} ref={(el) => { if (el) el.indeterminate = !allHere && here.some((id) => picked.has(id)); }} onChange={(e) => toggle(here, e.target.checked)} aria-label={l.pickPage} className={box} /></label></th>
                <td aria-hidden="true" className="font-bold text-muted-foreground lg:hidden">{l.pickPage}</td>
                {head("name", "max-lg:hidden")}{head("points", "w-28 max-lg:hidden")}{head("active", "w-40 max-lg:hidden")}{head("joined", "w-44 max-xl:hidden")}
                <th scope="col" className="w-40 px-3 font-bold text-muted-foreground max-lg:hidden">{t.settings.fullAccess}</th>
                <th scope="col" className="w-16 max-lg:hidden"><span className="sr-only">{c.insight.open}</span></th>
              </tr>
            </thead>
            <Flow as="tbody" className="divide-y max-lg:block">
              {rows.map((r) => {
                const on = !r.owner && (everyone || picked.has(r.id));
                return (
                  <tr key={r.id} className={cn("max-lg:grid max-lg:grid-cols-[3.25rem_minmax(0,1fr)_auto] max-lg:items-center", on ? "bg-primary-soft/60" : "hover:bg-surface-2")}>
                    <td className="py-1 pl-2">{!r.owner && <label className={tick}><input type="checkbox" checked={on} onChange={(e) => toggle([r.id], e.target.checked)} aria-label={fill(l.pick, { name: r.name })} className={box} /></label>}</td>
                    <td className="py-2.5 lg:px-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <NinjaCardButton id={r.id} label={`${t.ninja.card}: ${r.name}`} className="shrink-0"><Ninja look={r.look} className="size-11" /></NinjaCardButton>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold break-words"><Link href={`/${locale}/admin/learners/${r.id}`} aria-label={`${c.insight.open}: ${r.name}`} className="hover:text-primary-text hover:underline">{r.name}</Link>{r.owner && <Badge tone="info" icon={ShieldCheck}>{t.ninja.owner}</Badge>}{r.waiting && <Link href={`/${locale}/admin/orders`}><Badge tone="wait" icon={Clock} className="hover:underline">{l.statuses.waiting}</Badge></Link>}</p>
                          <p className="text-sm break-all text-muted-foreground">{r.email}</p>
                          <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm font-semibold lg:hidden"><span className="flex items-center gap-1"><Trophy aria-hidden="true" className="size-4 text-points" />{num(r.points)}<span className="sr-only">{t.points}</span></span><span className="flex items-center gap-1"><Clock aria-hidden="true" className="size-4 text-muted-foreground" /><span className="sr-only">{l.columns.active}</span>{r.last}</span></p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 max-lg:hidden"><span className="font-bold tabular-nums">{num(r.points)}</span><span className="block text-sm text-muted-foreground">{t.dash.level} {r.level}</span></td>
                    <td className="px-3 font-medium max-lg:hidden">{r.last}</td>
                    <td className="px-3 font-medium max-xl:hidden">{r.joined}</td>
                    <td className="px-3">{!r.owner && <AccessSwitch id={r.id} name={r.name} on={r.paid} />}{r.until && <span className="block pb-2 text-sm font-medium text-muted-foreground">{fill(t.pricing.until, { date: r.until })}</span>}</td>
                    <td className="pr-3 max-lg:hidden"><Link href={`/${locale}/admin/learners/${r.id}`} aria-label={`${c.insight.open}: ${r.name}`} title={c.insight.open} className="flex size-11 items-center justify-center rounded-md hover:bg-muted"><ChevronRight aria-hidden="true" className="size-5" /></Link></td>
                  </tr>
                );
              })}
            </Flow>
          </table>
        </ScrollBox>
      )}

      {total > sizes[0] && (
        <nav aria-label={l.pages} className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Segmented label={l.perPage} value={String(f.size)} onChange={(v) => go({ size: Number(v) as LearnerFilters["size"] })} options={sizes.map((s) => ({ value: String(s), label: s, name: fill(l.sizeOf, { n: s }) }))} />
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label={l.prev} disabled={f.page <= 1} onClick={() => go({ page: f.page - 1 })}><ChevronLeft aria-hidden="true" /></Button>
            <span className="px-1 font-semibold tabular-nums">{fill(l.pageOf, { n: num(f.page), total: num(pages) })}</span>
            <Button variant="outline" size="icon" aria-label={l.next} disabled={f.page >= pages} onClick={() => go({ page: f.page + 1 })}><ChevronRight aria-hidden="true" /></Button>
          </div>
        </nav>
      )}

      {amount > 0 && (
        <div data-dock="" role="region" aria-label={l.bulk} className="anim-pop sticky bottom-18 z-20 mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-border-strong bg-surface p-3 shadow-xl lg:bottom-4">
          <Button variant="ghost" size="icon" aria-label={l.unpick} disabled={saving} onClick={clear}><X aria-hidden="true" /></Button>
          <p className="pr-1 font-bold tabular-nums" aria-live="polite">{fill(l.chosen, { n: num(amount) })}</p>
          {!everyone && allHere && reachable > picked.size && <button type="button" onClick={() => setEveryone(true)} className="link min-h-11 px-1">{fill(l.pickAll, { n: num(reachable) })}</button>}
          <div className="flex items-center gap-2 max-sm:w-full max-sm:*:flex-1 sm:ml-auto">
            <Button busy={saving} onClick={() => apply(true)}><KeyRound aria-hidden="true" />{l.grant}</Button>
            <Button variant="danger" disabled={saving} onClick={() => apply(false)}><Lock aria-hidden="true" />{l.revoke}</Button>
          </div>
        </div>
      )}
    </>
  );
}
