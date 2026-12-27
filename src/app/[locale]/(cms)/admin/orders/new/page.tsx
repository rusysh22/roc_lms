import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OrderForm } from "@/components/cms/order-forms";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { billingOf } from "@/lib/billing";
import { jakartaDay } from "@/lib/progress";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ learner?: string | string[] }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const [{ site }, { learner: id }] = [await getCatalog(), await searchParams];
  const learner = typeof id === "string" ? await db().user.findFirst({ where: { id, role: "LEARNER" }, select: { id: true, name: true, email: true } }) : null;
  const c = cms[locale].orders;
  return (
    <div className="wrap pt-6">
      <Link href={`/${locale}/admin/orders`} className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft aria-hidden="true" className="size-4.5" />{c.back}</Link>
      <div className="-mt-6"><PageHead title={c.add} /></div>
      <OrderForm price={site.price} period={billingOf(site).period} today={jakartaDay()} learner={learner} />
    </div>
  );
}
