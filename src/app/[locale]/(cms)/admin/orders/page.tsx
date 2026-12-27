import { Check, X } from "lucide-react";
import { OrderActions } from "@/components/order-actions";
import { Paged, ScrollBox } from "@/components/pager";
import { Badge, formatDay, PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { messages } from "@/i18n/messages";
import { periodOf } from "@/lib/billing";
import { rupiah } from "@/lib/pricing";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const t = messages[locale];
  const a = t.admin;
  const user = { select: { name: true, email: true } };
  const [pending, history] = await Promise.all([
    db().order.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user }, take: 100 }),
    db().order.findMany({ where: { status: { not: "PENDING" } }, orderBy: { decidedAt: "desc" }, include: { user, decidedBy: user }, take: 50 }),
  ]);
  return (
    <div className="wrap">
      <PageHead title={cms[locale].nav.orders} />
      <h2 className="text-2xl">{a.pending}</h2>
      {pending.length ? (
        <Paged size={4} className="mt-4 space-y-3">
          {pending.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-points bg-points-soft p-5">
              <div className="min-w-0"><p className="text-2xl font-bold">{rupiah(o.amount)} <span className="text-base font-semibold">{t.pricing.per[periodOf(o.period)]}</span></p><p className="font-semibold break-words">{o.user.name}, {o.user.email}</p><p className="mt-1 font-medium"><span className="mono text-sm font-bold">{o.id}</span>, {formatDay(o.createdAt, locale)}</p></div>
              <OrderActions id={o.id} name={o.user.name} />
            </li>
          ))}
        </Paged>
      ) : <p className="mt-2 font-medium">{a.none}</p>}
      {history.length > 0 && <>
        <h2 className="mt-10 text-2xl">{a.history}</h2>
        <ScrollBox className="panel mt-4"><ul className="divide-y">{history.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 p-4"><span><span className="mono font-semibold">{o.id}</span>, <b>{o.user.name}</b>, {rupiah(o.amount)} {t.pricing.per[periodOf(o.period)]}</span><span className="flex flex-wrap items-center gap-3 font-medium"><Badge tone={o.status === "PAID" ? "ok" : "bad"} icon={o.status === "PAID" ? Check : X}>{t.order.status[o.status]}</Badge>{o.decidedAt && formatDay(o.decidedAt, locale)}{o.decidedBy && ` ${a.by} ${o.decidedBy.name}`}</span></li>)}</ul></ScrollBox>
      </>}
    </div>
  );
}
