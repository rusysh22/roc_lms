import { Check, Clock, FileDown, X } from "lucide-react";
import type { invoiceOf } from "@/server/invoice";
import { Badge, Button, Mark } from "./ui";

export const orderLook = { PENDING: { tone: "wait", icon: Clock }, PAID: { tone: "ok", icon: Check }, REJECTED: { tone: "bad", icon: X } } as const;

/** The invoice as a sheet of paper. The buyer and the owner see the same one. */
export function Invoice({ id, view: v, locale }: { id: string; view: Awaited<ReturnType<typeof invoiceOf>>; locale: string }) {
  const { t } = v;
  const look = orderLook[v.status];
  return (
    <article aria-label={`${t.title} ${v.no}`} className="panel overflow-hidden">
      <header data-color="green" className="cover flex flex-wrap items-center justify-between gap-4 p-5 sm:px-7">
        <p className="flex items-center gap-3 text-lg font-bold"><Mark className="h-8 w-auto shrink-0" />{v.seller.name}</p>
        <div className="sm:text-right"><h2 className="text-xl leading-tight">{t.title}</h2><p className="mono text-sm font-semibold">{v.no}</p></div>
      </header>
      <div className="space-y-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge tone={look.tone} icon={look.icon}>{t.statuses[v.status]}</Badge>
          <Button asChild variant="outline"><a href={`/api/orders/${id}/invoice?locale=${locale}`} download><FileDown aria-hidden="true" />{t.download}</a></Button>
        </div>
        <dl className="grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-muted-foreground">{t.from}</dt><dd className="font-bold">{v.seller.name}</dd>{[v.seller.address, v.seller.email, v.seller.tax && `${t.tax} ${v.seller.tax}`].filter(Boolean).map((s) => <dd key={s} className="break-words whitespace-pre-line">{s}</dd>)}</div>
          <div><dt className="text-sm text-muted-foreground">{t.to}</dt><dd className="font-bold break-words">{v.buyer.name}</dd><dd className="break-all">{v.buyer.email}</dd></div>
          <div><dt className="text-sm text-muted-foreground">{t.date}</dt><dd className="font-semibold">{v.date}</dd></div>
          <div><dt className="text-sm text-muted-foreground">{t.code}</dt><dd className="mono font-semibold">{id}</dd></div>
        </dl>
        <table className="w-full text-left">
          <thead><tr className="border-b-2 border-border-strong"><th scope="col" className="py-2.5 font-bold">{t.about}</th><th scope="col" className="py-2.5 text-right font-bold">{t.amount}</th></tr></thead>
          <tbody><tr className="border-b"><td className="py-3.5 pr-4">{v.item}</td><td className="py-3.5 text-right font-semibold whitespace-nowrap tabular-nums">{v.total}</td></tr></tbody>
          <tfoot><tr><th scope="row" className="pt-4 text-lg font-bold">{t.total}</th><td className="pt-4 text-right text-2xl font-bold tabular-nums">{v.total}</td></tr></tfoot>
        </table>
        {v.decided && <p className="border-t pt-4 font-semibold">{(v.status === "PAID" ? t.paidOn : t.refusedOn).replace("{date}", v.decided)}{v.method && `, ${v.method}`}{v.status === "REJECTED" && v.reason && <span className="mt-1 block font-medium break-words text-danger">{v.reason}</span>}</p>}
      </div>
    </article>
  );
}
