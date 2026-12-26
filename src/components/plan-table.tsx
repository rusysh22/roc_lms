import { Check, Minus } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { rupiah } from "@/lib/pricing";
import { createOrder } from "@/server/actions";
import { getCatalog } from "@/server/catalog";
import { Button } from "./ui";

export async function PlanTable({ locale, owned }: { locale: Locale; owned: boolean }) {
  const t = messages[locale];
  const p = t.pricing;
  const { price, priceBefore } = (await getCatalog()).site;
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
        <div>
          <p><span className="text-3xl font-bold tracking-tight">{rupiah(price)}</span> <span className="text-muted-foreground">{p.once}</span></p>
          {priceBefore > price && <p className="font-medium text-muted-foreground">{p.before} <s>{rupiah(priceBefore)}</s></p>}
        </div>
        {owned ? (
          <Button asChild variant="outline" size="lg"><Link href={`/${locale}/dashboard`}><Check aria-hidden="true" />{p.owned}</Link></Button>
        ) : (
          <form action={createOrder.bind(null, locale)} className="max-sm:w-full"><Button size="lg" className="max-sm:w-full">{p.buy}</Button></form>
        )}
      </div>
    </div>
  );
}
