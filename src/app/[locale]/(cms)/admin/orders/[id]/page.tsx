import { ArrowLeft, Check, FilePlus2, MailCheck, MailX, ShoppingCart, UserRound, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NoteForm } from "@/components/cms/note-form";
import { Decide, Resend } from "@/components/cms/order-forms";
import { Invoice } from "@/components/invoice";
import { Button } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill, messages } from "@/i18n/messages";
import { hasAccess } from "@/lib/billing";
import { cn } from "@/lib/cn";
import { formatDay, formatTime } from "@/lib/day";
import { eventKinds, isMethod, type EventKind } from "@/lib/invoice";
import { jakartaDay } from "@/lib/progress";
import { saveOrderNote } from "@/server/cms-actions";
import { db } from "@/server/db";
import { invoiceOf } from "@/server/invoice";
import { requireAdmin } from "@/server/user";

const looks: Record<EventKind, [typeof Check, string]> = {
  created: [ShoppingCart, "bg-info-soft text-info"], made: [FilePlus2, "bg-info-soft text-info"], mailed: [MailCheck, "bg-on-soft text-on-text"], unmailed: [MailX, "bg-points-soft text-points"], paid: [Check, "bg-on text-primary-foreground"], rejected: [X, "bg-danger-soft text-danger"],
};
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  await requireAdmin();
  const order = await db().order.findUnique({ where: { id }, include: { events: { orderBy: { at: "desc" } }, user: { select: { id: true, name: true, premiumAt: true, premiumUntil: true } } } });
  if (!order) notFound();
  const [c, t] = [cms[locale], messages[locale]];
  const o = c.orders;
  const view = await invoiceOf(order, locale);
  const kind = (k: string) => eventKinds.find((x) => x === k) ?? "created";
  const detail = (e: { kind: string; detail: string }) => e.kind === "unmailed" ? (e.detail === "setup" ? o.setup : o.failed) : isMethod(e.detail) ? t.invoice.methods[e.detail] : e.detail;
  const until = order.user.premiumUntil;
  return (
    <div className="wrap pt-6">
      <Link href={`/${locale}/admin/orders`} className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft aria-hidden="true" className="size-4.5" />{o.back}</Link>
      <header className="mt-2 mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1 className="text-3xl leading-tight break-words">{order.buyerName}</h1><p className="mono mt-1 font-semibold text-muted-foreground">{view.no}</p></div>
        <div className="flex flex-wrap gap-2"><Resend id={id} email={order.buyerEmail} />{order.status === "PENDING" && <Decide id={id} name={order.buyerName} amount={order.amount} today={jakartaDay()} />}</div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <Invoice id={id} view={view} locale={locale} />
        <div className="grid min-w-0 gap-5">
          <section className="panel p-5">
            <h2 className="text-lg">{o.buyer}</h2>
            <p className="mt-2 font-bold break-words">{order.user.name}</p>
            <p className="font-medium">{o.learnerPage}: {!hasAccess(order.user) ? t.settings.freeAccess : until ? fill(t.pricing.until, { date: formatDay(until, locale) }) : c.insight.forever}</p>
            <Button asChild variant="outline" className="mt-4"><Link href={`/${locale}/admin/learners/${order.user.id}`}><UserRound aria-hidden="true" />{o.profile}</Link></Button>
          </section>
          <section className="panel p-5">
            <h2 className="text-lg">{o.history}</h2>
            <ol className="scroll-box mt-4 max-h-96">
              {order.events.map((e) => { const [Icon, paint] = looks[kind(e.kind)]; return (
                <li key={e.id} className="group relative flex gap-3 pb-5 last:pb-0">
                  <span aria-hidden="true" className="absolute top-9 bottom-0 left-4.5 w-px bg-border-strong group-last:hidden" />
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", paint)}><Icon aria-hidden="true" className="size-4.5" /></span>
                  <div className="min-w-0"><p className="font-bold">{o.events[kind(e.kind)]}</p><p className="text-sm text-muted-foreground">{formatTime(e.at, locale)}{e.by && ` ${fill(o.by, { name: e.by })}`}</p>{e.detail && <p className="text-sm font-medium break-words">{detail(e)}</p>}</div>
                </li>
              ); })}
            </ol>
          </section>
          <NoteForm id={id} note={order.note} save={saveOrderNote} />
        </div>
      </div>
    </div>
  );
}
