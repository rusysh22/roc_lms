import { Check, ExternalLink, KeyRound, Minus } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { billingOf, hasAccess, type Access } from "@/lib/billing";
import { formatDay } from "@/lib/day";
import { rupiah } from "@/lib/pricing";
import { createOrder } from "@/server/actions";
import { getPlans, productPage } from "@/server/berlanggan";
import { getCatalog } from "@/server/catalog";
import { Button } from "./ui";

export async function PlanTable({ locale, user }: { locale: Locale; user: (NonNullable<Access> & { byLicense: boolean }) | null }) {
  const t = messages[locale];
  const p = t.pricing;
  const { site } = await getCatalog();
  const { price, priceBefore } = site;
  const { provider, period, slug } = billingOf(site);
  const open = hasAccess(user);
  const until = open ? user!.premiumUntil : null;
  // Access without an end, or one that Berlanggan renews, needs no button to buy.
  const owned = open && (!until || user!.byLicense);
  const mark = (yes: boolean) => yes
    ? <><Check aria-hidden="true" className="mx-auto size-5 text-primary-text" /><span className="sr-only">{p.yes}</span></>
    : <><Minus aria-hidden="true" className="mx-auto size-5 text-border-strong" /><span className="sr-only">{p.no}</span></>;
  return (
    <div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="align-bottom">
            <th scope="col" className="pb-4 text-left"><span className="sr-only">{p.feature}</span></th>
            <th scope="col" className="w-20 px-2 pb-4 text-center text-lg sm:w-28">{t.free}</th>
            <th scope="col" className="w-32 rounded-t-lg bg-primary-soft px-2 pt-4 pb-4 text-center text-lg sm:w-40">{t.paid}</th>
          </tr>
        </thead>
        <tbody>
          {p.rows.map(([label, free, paid]) => (
            <tr key={label} className="border-t">
              <th scope="row" className="py-3 pr-3 text-left font-normal">{label}</th>
              <td>{mark(free)}</td>
              <td className="bg-primary-soft">{mark(paid)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-b-lg rounded-tl-lg bg-primary-soft p-5">
        {owned ? (
          <>
            <p className="text-lg font-bold">{p.owned}</p>
            <Button asChild variant="outline" size="lg"><Link href={`/${locale}/dashboard`}><Check aria-hidden="true" />{t.order.learn}</Link></Button>
          </>
        ) : provider === "berlanggan" ? <Plans locale={locale} slug={slug} guest={!user} /> : (
          <>
            <div>
              <p><span className="text-3xl font-bold tracking-tight">{rupiah(price)}</span> <span className="font-medium">{p.per[period]}</span></p>
              {priceBefore > price && <p className="font-medium text-muted-foreground">{p.before} <s>{rupiah(priceBefore)}</s></p>}
              {until && <p className="font-medium">{fill(p.until, { date: formatDay(until, locale) })}</p>}
            </div>
            <form action={createOrder.bind(null, locale)} className="max-sm:w-full"><Button size="lg" className="max-sm:w-full">{until ? p.renew : p.buy}</Button></form>
          </>
        )}
      </div>
    </div>
  );
}

/** The plans as they are on Berlanggan right now. Visitors make an account first, so the key has a home. */
async function Plans({ locale, slug, guest }: { locale: Locale; slug: string; guest: boolean }) {
  const p = messages[locale].pricing;
  const shown = await getPlans(slug);
  const signUp = `/${locale}/sign-up?next=${encodeURIComponent(`/${locale}/pricing`)}`;
  const go = (url: string, label: string, name: string) => (
    <Button asChild size="lg" className="max-sm:w-full">{guest ? <Link href={signUp} aria-label={name}>{label}</Link> : <a href={url} target="_blank" rel="noopener noreferrer" aria-label={name}><ExternalLink aria-hidden="true" />{label}</a>}</Button>
  );
  return (
    <div className="w-full space-y-4">
      {shown?.length ? (
        <ul className="space-y-3">
          {shown.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-md border border-border-strong bg-surface p-4">
              <div><h3 className="text-lg">{x.name}</h3><p><span className="text-2xl font-bold tracking-tight">{rupiah(x.price)}</span> <span className="font-medium">{p.per[x.period]}</span></p></div>
              {go(x.url, p.buy, fill(p.choose, { name: x.name }))}
            </li>
          ))}
        </ul>
      ) : go(productPage(slug), p.product, p.product)}
      <Link href={`/${locale}/settings#license`} className="link inline-flex min-h-11 items-center gap-2"><KeyRound aria-hidden="true" className="size-4.5" />{p.haveKey}</Link>
    </div>
  );
}
