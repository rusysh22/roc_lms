import { Check, Clock, Download, KeyRound, ReceiptText, ShieldCheck, Sprout, X } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { AboutForm } from "@/components/about-form";
import { LicenseCard } from "@/components/license-card";
import { NinjaForm, ProfileForm } from "@/components/profile-form";
import { SecurityForm } from "@/components/security-form";
import { SettingsTabs } from "@/components/settings-tabs";
import { Badge, Button, PageHead } from "@/components/ui";
import { aboutOf } from "@/content/about";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { billingOf, hasAccess } from "@/lib/billing";
import { formatDay } from "@/lib/day";
import { deviceOf } from "@/lib/device";
import { rupiah } from "@/lib/pricing";
import { auth } from "@/server/auth";
import { productPage } from "@/server/berlanggan";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.settings.title };
}
const Row = ({ name, children }: { name: string; children: React.ReactNode }) => <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-3"><dt className="text-muted-foreground">{name}</dt><dd className="font-semibold break-all">{children}</dd></div>;

export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await requireUser(locale, "/settings");
  const t = messages[locale];
  const s = t.settings;
  const [{ points }, { site }, accounts, sessions, orders, session] = await Promise.all([
    snapshot(user.id), getCatalog(),
    db().account.findMany({ where: { userId: user.id }, select: { providerId: true } }),
    db().session.findMany({ where: { userId: user.id, expiresAt: { gt: new Date() } }, orderBy: { updatedAt: "desc" }, select: { id: true, userAgent: true, updatedAt: true } }),
    db().order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    auth().api.getSession({ headers: await headers() }),
  ]);
  const license = user.license;
  const end = license && user.byLicense ? license.expiresAt : user.premiumUntil;
  const billing = billingOf(site);
  const admin = user.role === "ADMIN";
  const full = hasAccess(user);
  const devices = sessions.map((x) => ({ key: x.id, name: deviceOf(x.userAgent) ?? s.unknownDevice, seen: fill(s.lastSeen, { day: formatDay(x.updatedAt, locale) }), here: x.id === session?.session.id })).sort((a, b) => Number(b.here) - Number(a.here));
  return (
    <div className="wrap">
      <PageHead title={s.title} />
      <SettingsTabs
        ninja={<NinjaForm look={ninjaOf(user)} points={points} user={{ id: user.id, name: user.name, admin }} />}
        account={
          <div className="grid items-start gap-5 *:min-w-0 lg:grid-cols-2">
            <div className="grid gap-5">
              <ProfileForm user={{ name: user.name, board: user.showOnLeaderboard, festive: user.festive !== false }} />
              <section className="panel p-5 sm:p-6">
                <h2 className="text-xl">{s.data}</h2>
                <dl className="mt-2 divide-y">
                  <Row name={s.email}>{user.email}</Row>
                  <Row name={s.joined}>{formatDay(user.createdAt, locale)}</Row>
                  <Row name={s.method}>{[accounts.some((a) => a.providerId === "google") && "Google", accounts.some((a) => a.providerId === "credential") && s.emailPassword].filter(Boolean).join(", ")}</Row>
                </dl>
                <Button asChild variant="outline" className="mt-3"><a href="/api/me" download><Download aria-hidden="true" />{s.download}</a></Button>
                <p className="mt-3 text-sm text-muted-foreground">{s.erase} <Link href={`/${locale}/privacy`} className="link">{t.nav.privacy}</Link></p>
              </section>
            </div>
            <SecurityForm devices={devices} password={accounts.some((a) => a.providerId === "credential")} />
          </div>
        }
        access={
          <div className="max-w-3xl">
            <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
              <div><h2 className="mb-2 text-xl">{s.access}</h2><p className="flex flex-wrap items-center gap-3">
                {admin ? <Badge tone="info" icon={ShieldCheck}>{t.ninja.owner}</Badge> : full ? <Badge tone="ok" icon={KeyRound}>{s.fullAccess}</Badge> : <Badge tone="off" icon={Sprout}>{s.freeAccess}</Badge>}
                <span className="font-medium">{admin || (full && !end) ? s.noEnd : full && end ? fill(t.pricing.until, { date: formatDay(end, locale) }) : t.locked.body}</span>
              </p></div>
              {!admin && !full && <Button asChild size="lg"><Link href={`/${locale}/pricing`}><KeyRound aria-hidden="true" />{t.practice.lockedCta}</Link></Button>}
            </section>
            {(license || billing.provider === "berlanggan") && <LicenseCard manage={billing.slug ? productPage(billing.slug) : undefined} license={license && { end: license.key.slice(-4), status: license.status, until: license.expiresAt && formatDay(license.expiresAt, locale) }} />}
            <section className="panel mt-5 p-5 sm:p-6">
              <h2 className="text-xl">{s.orders}</h2>
              {orders.length ? <ul className="mt-2 divide-y">{orders.map((o) => <li key={o.id}><Link href={`/${locale}/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:text-primary-text"><ReceiptText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1"><span className="block font-bold">{rupiah(o.amount)}</span><span className="text-sm text-muted-foreground"><span className="mono">{o.id}</span>, {formatDay(o.createdAt, locale)}</span></span><Badge tone={o.status === "PAID" ? "ok" : o.status === "PENDING" ? "wait" : "bad"} icon={o.status === "PAID" ? Check : o.status === "PENDING" ? Clock : X}>{t.order.status[o.status]}</Badge></Link></li>)}</ul> : <p className="mt-2 text-muted-foreground">{s.noOrders}</p>}
            </section>
          </div>
        }
        about={<AboutForm about={aboutOf(user.about)} />}
      />
    </div>
  );
}
