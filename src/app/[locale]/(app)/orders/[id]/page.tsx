import { Check, Clock, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { rupiah } from "@/lib/pricing";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { requireUser } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const user = await requireUser(locale, `/orders/${id}`);
  const order = await db().order.findFirst({ where: { id, userId: user.id } });
  if (!order) notFound();
  const t = messages[locale].order;
  const Icon = { PENDING: Clock, PAID: Check, REJECTED: X }[order.status];
  const body = { PENDING: t.pendingBody, PAID: t.paidBody, REJECTED: t.rejectedBody }[order.status];
  const { instructions: steps, whatsapp: phone } = (await getCatalog()).site;
  return (
    <div className="wrap max-w-2xl pt-10">
      <h1 className="flex items-center gap-3 text-3xl"><Icon aria-hidden="true" className="size-7 text-primary-text" />{t.status[order.status]}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{body}</p>
      <dl className="panel mt-6 grid gap-5 p-6 sm:grid-cols-2">
        <div><dt className="text-sm text-muted-foreground">{t.amount}</dt><dd className="text-2xl font-bold">{rupiah(order.amount)}</dd></div>
        <div><dt className="text-sm text-muted-foreground">{t.code}</dt><dd className="mono text-lg font-semibold">{order.id}</dd></div>
      </dl>
      {order.status === "PENDING" && (
        <section className="mt-8">
          <h2 className="text-xl">{t.steps}</h2>
          <p className="mt-2 leading-7 whitespace-pre-line">{steps || t.noSteps}</p>
          {phone && <Button asChild className="mt-5"><a target="_blank" rel="noopener noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(fill(t.waMessage, { code: order.id }))}`}><MessageCircle aria-hidden="true" />{t.confirm}</a></Button>}
        </section>
      )}
      {order.status !== "PENDING" && <Button asChild className="mt-6"><Link href={`/${locale}/${order.status === "PAID" ? "dashboard" : "pricing"}`}>{order.status === "PAID" ? t.learn : messages[locale].practice.lockedCta}</Link></Button>}
    </div>
  );
}
