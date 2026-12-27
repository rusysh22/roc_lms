import { FileDown, Plus } from "lucide-react";
import Link from "next/link";
import { Orders } from "@/components/cms/orders";
import { Button, PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { periodOf } from "@/lib/billing";
import { formatShort } from "@/lib/day";
import { invoiceNo } from "@/lib/invoice";
import { readOrderFilters } from "@/lib/order-filters";
import { listOrders } from "@/server/orders";
import { requireAdmin } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const asked = readOrderFilters(await searchParams);
  const { rows, page, ...rest } = await listOrders(asked);
  return (
    <div className="wrap">
      <PageHead title={c.nav.orders}><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><a href={`/api/cms/export?kind=orders&locale=${locale}`} download><FileDown aria-hidden="true" />{c.orders.export}</a></Button><Button asChild><Link href={`/${locale}/admin/orders/new`}><Plus aria-hidden="true" />{c.orders.add}</Link></Button></div></PageHead>
      <Orders {...rest} filters={{ ...asked, page }} rows={rows.map((o) => ({
        id: o.id, no: invoiceNo(o), name: o.buyerName, email: o.buyerEmail, amount: o.amount, per: c.pay.periods[periodOf(o.period)], status: o.status, created: formatShort(o.createdAt, locale), mailed: o.events[0] ? o.events[0].kind === "mailed" : null,
      }))} />
    </div>
  );
}
