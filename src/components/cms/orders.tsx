"use client";
import { ChevronRight, MailCheck, MailX, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { nextOrderSort, orderQuery, orderRanges, orderSizes, orderSorts, orderStatuses, readOrderFilters, type OrderFilters } from "@/lib/order-filters";
import { rupiah } from "@/lib/pricing";
import { Combo, Segmented } from "../controls";
import { orderLook } from "../invoice";
import { ScrollBox } from "../pager";
import { Badge, Button } from "../ui";
import { useCms } from "./fields";
import { SortHead, TablePager } from "./table";

export type OrderRow = { id: string; no: string; name: string; email: string; amount: number; per: string; status: keyof typeof orderLook; created: string; mailed: boolean | null };

export function Orders({ rows, counts, sums, total, pages, filters: f }: { rows: OrderRow[]; counts: Record<OrderFilters["status"], number>; sums: { PAID: number; PENDING: number }; total: number; pages: number; filters: OrderFilters }) {
  const { c, locale } = useCms();
  const o = c.orders;
  const router = useRouter();
  const [loading, load] = useTransition();
  const [query, setQuery] = useState(f.q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (next: Partial<OrderFilters>) => {
    clearTimeout(timer.current);
    load(() => router.replace(`/${locale}/admin/orders${orderQuery({ ...f, q: query.trim(), page: 1, ...next })}`, { scroll: false }));
  };
  const type = (text: string) => { setQuery(text); clearTimeout(timer.current); timer.current = setTimeout(() => go({ q: text.trim() }), 350); };
  const num = (n: number) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const sort = (key: OrderFilters["sort"]) => ({ dir: f.sort === key ? f.dir : null, onClick: () => go(nextOrderSort(f, key)) });
  const filtered = Boolean(f.q) || f.status !== "all" || f.range !== "any";
  const mail = (r: OrderRow) => r.mailed === null ? null : <span className={cn("flex items-center gap-1.5 text-sm font-semibold", r.mailed ? "text-on-text" : "text-muted-foreground")}>{r.mailed ? <MailCheck aria-hidden="true" className="size-4.5" /> : <MailX aria-hidden="true" className="size-4.5" />}{r.mailed ? o.mailed : o.unmailed}</span>;
  return (
    <>
      <section aria-label={o.filter} className="panel grid items-center gap-3 p-3 md:grid-cols-[1fr_14rem]">
        <label className="relative block"><span className="sr-only">{o.search}</span><Search aria-hidden="true" className="absolute top-3 left-3 size-5" /><input type="search" value={query} maxLength={100} placeholder={o.search} onChange={(e) => type(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go({})} className="field pl-10" /></label>
        <Combo hideLabel label={o.range} value={f.range} onChange={(v) => go({ range: v as OrderFilters["range"] })} options={orderRanges.map((r) => ({ value: r, label: o.ranges[r] }))} />
        <Segmented label={o.status} value={f.status} onChange={(status) => go({ status })} className="md:col-span-2 md:justify-self-start" options={orderStatuses.map((s) => ({ value: s, label: <>{o.statuses[s]}<span className="rounded-sm bg-current/12 px-1.5 text-sm tabular-nums">{num(counts[s])}</span></> }))} />
        <Combo hideLabel className="lg:hidden" label={o.sort} value={`${f.sort}-${f.dir}`} onChange={(v) => { const [sort, dir] = v.split("-"); go({ sort: sort as OrderFilters["sort"], dir: dir as OrderFilters["dir"] }); }} options={orderSorts.flatMap((s) => (["desc", "asc"] as const).map((d) => ({ value: `${s}-${d}`, label: o.sorts[`${s}-${d}`] })))} />
      </section>

      <div className="mt-5 mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p aria-live="polite" className="font-bold">{total ? fill(o.showing, { from: num((f.page - 1) * f.size + 1), to: num((f.page - 1) * f.size + rows.length), total: num(total) }) : filtered ? o.none : o.empty}</p>
        <div className="flex flex-wrap items-center gap-x-5">
          <p className="font-medium">{o.received} <b className="tabular-nums">{rupiah(sums.PAID)}</b></p>
          <p className="font-medium">{o.waitingSum} <b className="tabular-nums">{rupiah(sums.PENDING)}</b></p>
          {filtered && <Button variant="ghost" onClick={() => { setQuery(""); go({ ...readOrderFilters({}), sort: f.sort, dir: f.dir, size: f.size }); }}><RotateCcw aria-hidden="true" />{o.reset}</Button>}
        </div>
      </div>

      {rows.length > 0 && (
        <ScrollBox aria-busy={loading} className={cn("panel transition-opacity", loading && "opacity-60")}>
          <table className="w-full text-left max-lg:block lg:table-fixed">
            <thead className="sticky top-0 z-10 bg-surface-2 shadow-[0_1px_0_var(--border-strong)] max-lg:hidden">
              <tr>
                <th scope="col" className="w-46 px-4 font-bold text-muted-foreground">{o.columns.invoice}</th>
                <SortHead label={o.columns.buyer} {...sort("buyer")} />
                <SortHead end label={o.columns.amount} className="w-32" {...sort("amount")} />
                <th scope="col" className="w-34 px-3 font-bold text-muted-foreground">{o.columns.status}</th>
                <SortHead label={o.columns.created} className="w-32" {...sort("created")} />
                <th scope="col" className="w-34 px-3 font-bold text-muted-foreground max-xl:hidden">{o.columns.mail}</th>
                <th scope="col" className="w-11"><span className="sr-only">{o.open}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y max-lg:block">
              {rows.map((r) => (
                // The link of the first cell stretches over the whole row.
                <tr key={r.id} className="relative hover:bg-surface-2 has-focus-visible:bg-surface-2 max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-x-3 max-lg:gap-y-1 max-lg:p-4">
                  <td className="lg:px-4 lg:py-3"><Link onClick={() => clearTimeout(timer.current)} href={`/${locale}/admin/orders/${r.id}`} aria-label={`${o.open}: ${r.no}`} className="mono text-sm font-bold after:absolute after:inset-0">{r.no}</Link><span className="mono block text-sm text-muted-foreground max-lg:hidden">{r.id}</span></td>
                  <td className="min-w-0 max-lg:col-start-1 lg:px-3 lg:py-3"><span className="block font-bold break-words">{r.name}</span><span className="block text-sm wrap-anywhere text-muted-foreground">{r.email}</span></td>
                  <td className="text-right max-lg:col-start-2 max-lg:row-start-2 lg:px-3"><span className="block font-bold whitespace-nowrap tabular-nums">{rupiah(r.amount)}</span><span className="block text-sm text-muted-foreground">{r.per}</span></td>
                  <td className="max-lg:col-start-2 max-lg:row-start-1 lg:px-3"><Badge tone={orderLook[r.status].tone} icon={orderLook[r.status].icon}>{o.statuses[r.status]}</Badge></td>
                  <td className="font-medium max-lg:col-start-1 max-lg:text-sm lg:px-3">{r.created}</td>
                  <td className="max-lg:col-start-2 max-lg:row-start-3 lg:px-3 lg:max-xl:hidden">{mail(r)}</td>
                  <td className="pr-3 max-lg:hidden"><ChevronRight aria-hidden="true" className="size-5 text-muted-foreground" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollBox>
      )}
      {total > orderSizes[0] && <TablePager page={f.page} pages={pages} size={f.size} sizes={orderSizes} onPage={(page) => go({ page })} onSize={(size) => go({ size })} />}
    </>
  );
}
