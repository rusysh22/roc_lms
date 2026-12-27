"use client";
import { CircleAlert, CircleCheck, Copy, Plug } from "lucide-react";
import { useState, useTransition } from "react";
import { fill, messages } from "@/i18n/messages";
import { periods, providers, type Billing } from "@/lib/billing";
import { rupiah } from "@/lib/pricing";
import { testBerlanggan } from "@/server/cms-actions";
import { Segmented } from "../controls";
import { toast } from "../feedback";
import { Badge, Button } from "../ui";
import { useCms } from "./fields";

export type Hookup = { url: string; secret: boolean; sign: boolean };
/** Who collects the money. Order on this site, or plans on Berlanggan. */
export function PayForm({ billing: b, onChange, hookup, children }: { billing: Billing; onChange: (b: Billing) => void; hookup: Hookup; children: React.ReactNode }) {
  const { c, locale } = useCms();
  const p = c.pay;
  const per = messages[locale].pricing.per;
  const [plans, setPlans] = useState<Awaited<ReturnType<typeof testBerlanggan>>>();
  const [busy, start] = useTransition();
  const set = (v: Partial<Billing>) => onChange({ ...b, ...v });
  const state = (label: string, on: boolean) => <li className="flex min-h-11 items-center justify-between gap-3"><span className="font-semibold">{label}</span><Badge tone={on ? "ok" : "off"} icon={on ? CircleCheck : CircleAlert}>{on ? p.on : p.off}</Badge></li>;
  return (
    <>
      <div className="space-y-2">
        <p className="font-semibold">{p.provider}</p>
        <Segmented label={p.provider} value={b.provider} onChange={(provider) => set({ provider })} options={providers.map((v) => ({ value: v, label: p.providers[v] }))} />
        <p className="text-muted-foreground">{p.hints[b.provider]}</p>
      </div>
      {b.provider === "berlanggan" ? (
        <div className="space-y-5">
          <div>
            <label htmlFor="pay-slug" className="mb-1.5 block font-semibold">{p.slug}</label>
            <div className="flex flex-wrap gap-2">
              <input id="pay-slug" className="field min-w-0 flex-1 basis-56" maxLength={300} placeholder={c.eg.slug} value={b.slug} onChange={(e) => { set({ slug: e.target.value }); setPlans(undefined); }} />
              <Button type="button" variant="outline" busy={busy} disabled={!b.slug.trim()} onClick={() => start(async () => { setPlans(await testBerlanggan(b.slug).catch(() => null)); })}><Plug aria-hidden="true" />{p.test}</Button>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{p.slugHint}</p>
          </div>
          <div aria-live="polite" className="empty:hidden">
            {plans?.length ? (
              <div className="anim-rise rounded-md border-2 border-on bg-on-soft p-4"><p className="flex items-center gap-2 font-bold text-on-text"><CircleCheck aria-hidden="true" className="size-5" />{fill(p.found, { n: plans.length })}</p><ul className="mt-2 space-y-1">{plans.map((x, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 font-medium"><span>{x.name}</span><span className="tabular-nums">{rupiah(x.price)} {per[x.period]}</span></li>)}</ul></div>
            ) : plans !== undefined && <p className="anim-rise flex items-center gap-2 rounded-md bg-danger-soft p-4 font-semibold text-danger"><CircleAlert aria-hidden="true" className="size-5 shrink-0" />{p.missing}</p>}
          </div>
          <div>
            <p className="mb-1.5 font-semibold">{p.hook}</p>
            <div className="flex flex-wrap items-center gap-2"><code className="mono min-w-0 flex-1 basis-64 rounded-md bg-muted px-3 py-2.5 text-sm break-all">{hookup.url}</code><Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(hookup.url).then(() => toast("success", p.copied), () => toast("error", c.editor.failed))}><Copy aria-hidden="true" />{p.copy}</Button></div>
            <p className="mt-1 text-sm text-muted-foreground">{p.hookHint}</p>
          </div>
          <div className="border-t pt-3"><ul>{state(p.secret, hookup.secret)}{state(p.sign, hookup.sign)}</ul><p className="mt-1 text-sm text-muted-foreground">{p.env}</p></div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <p className="font-semibold">{p.period}</p>
            <Segmented label={p.period} value={b.period} onChange={(period) => set({ period })} options={periods.map((v) => ({ value: v, label: p.periods[v] }))} />
          </div>
          {b.provider === "link" && <label className="block"><span className="mb-1.5 block font-semibold">{p.link}</span><input className="field" type="url" maxLength={300} placeholder={c.eg.payLink} value={b.link} onChange={(e) => set({ link: e.target.value })} /></label>}
          {children}
        </>
      )}
      {(b.provider === "berlanggan" || b.period !== "once") && <p className="flex items-start gap-2 rounded-md bg-points-soft p-3 font-medium"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-points" />{p.terms}</p>}
    </>
  );
}
