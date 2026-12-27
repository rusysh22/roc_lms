import { ArrowRight, Check, CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TileGrid } from "@/components/nav";
import { navUser } from "@/components/shell";
import { Tour } from "@/components/tour";
import { Badge, Button, PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill, messages } from "@/i18n/messages";
import { billingOf } from "@/lib/billing";
import { rupiah } from "@/lib/pricing";
import { addDays, jakartaDay } from "@/lib/progress";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { openNow } from "@/server/learners";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const [learners, paid, active, waiting, income, { site }] = await Promise.all([
    db().user.count(),
    db().user.count({ where: openNow() }),
    db().activityDay.findMany({ where: { day: { gt: addDays(jakartaDay(), -7) } }, distinct: ["userId"], select: { userId: true } }),
    db().order.count({ where: { status: "PENDING" } }),
    db().order.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    getCatalog(),
  ]);
  const facts: [string, string | number][] = [[c.home.income, rupiah(income._sum.amount ?? 0)], [c.home.learners, learners], [c.home.paid, paid], [c.home.active, active.length]];
  const settings = `/${locale}/admin/settings`;
  const billing = billingOf(site);
  const steps: [string, boolean, string | null][] = [
    ...(billing.provider === "berlanggan"
      ? [[c.home.steps.product, Boolean(billing.slug), settings], [c.home.steps.hook, Boolean(process.env.BERLANGGAN_WEBHOOK_SECRET), null]] as [string, boolean, string | null][]
      : [[c.home.steps.whatsapp, Boolean(site.whatsapp), settings], billing.provider === "link" ? [c.home.steps.link, Boolean(billing.link), settings] : [c.home.steps.instructions, Boolean(site.instructions), settings]] as [string, boolean, string | null][]),
    [c.home.steps.google, Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), null], [c.home.steps.mail, Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM), null],
  ];
  return (
    <div className="wrap">
      <PageHead title={c.nav.home} />
      <Tour name="cms" />
      <dl data-tour="facts" className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map(([label, n]) => <div key={label} className="panel flex flex-col-reverse p-5"><dt className="font-semibold text-muted-foreground">{label}</dt><dd className="text-2xl font-bold tabular-nums sm:text-3xl">{n}</dd></div>)}
      </dl>
      <section className={`mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg p-5 ${waiting ? "border-2 border-points bg-points-soft" : "panel"}`}>
        <h2 className="text-xl">{waiting ? fill(c.home.waiting, { n: waiting }) : c.home.none}</h2>
        <Button asChild variant={waiting ? "primary" : "outline"}><Link href={`/${locale}/admin/orders`}>{c.home.open}<ArrowRight aria-hidden="true" /></Link></Button>
      </section>
      <h2 className="mt-10 mb-4 text-2xl">{messages[locale].nav.menu}</h2>
      <TileGrid area="cms" user={await navUser()} skip="admin" />
      <h2 className="mt-10 text-2xl">{c.home.setup}</h2>
      <ul data-tour="setup" className="panel mt-4 divide-y">
        {steps.map(([label, ok, href]) => (
          <li key={label} className="flex min-h-14 items-center gap-3 px-4">
            <span className="flex-1 font-semibold">{label}</span>
            {!ok && (href ? <Link href={href} className="link">{c.list.edit}</Link> : <span className="text-sm font-medium text-muted-foreground">{c.home.env}</span>)}
            <Badge tone={ok ? "ok" : "wait"} icon={ok ? Check : CircleAlert}>{ok ? c.home.ready : c.home.todo}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
