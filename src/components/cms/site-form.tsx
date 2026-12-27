"use client";
import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { covers, locales, type Locale, type Promo, type Seller, type SiteData } from "@/content/types";
import { seasonOf } from "@/content/seasons";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { billingOf } from "@/lib/billing";
import { rupiah } from "@/lib/pricing";
import { saveSite } from "@/server/cms-actions";
import { Segmented } from "../controls";
import { toast } from "../feedback";
import { Flag } from "../flag";
import { Button } from "../ui";
import { Flow, shift } from "../flow";
import { PayForm, type Hookup } from "./pay-form";
import { SeasonForm, type Runs } from "./season-form";
import { drop, LangSwitch, Move, put, TextL, useCms } from "./fields";

export function SiteForm({ site: first, hookup, today, runs }: { site: SiteData; hookup: Hookup; today: string; runs: Runs }) {
  const { c } = useCms();
  const s = c.site;
  const [site, setSite] = useState(first);
  const [lang, setLang] = useState<Locale>("id");
  const [pending, start] = useTransition();
  const promos = site.promos ?? [];
  const [keys, setKeys] = useState(() => promos.map((_, i) => i));
  const setPromo = (i: number, v: Partial<Promo>) => set({ promos: put(promos, i, { ...promos[i], ...v }) });
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); set({ promos: shift(promos, from, to) }); };
  const set = (v: Partial<SiteData>) => { setSite((x) => ({ ...x, ...v })); };
  const money = (key: "price" | "priceBefore", label: string, hint: string) => (
    <label className="block"><span className="mb-1.5 block font-semibold">{label}</span><input inputMode="numeric" className="field text-lg font-bold" value={site[key] || ""} placeholder={c.eg[key === "price" ? "price" : "before"]} onChange={(e) => set({ [key]: Number(e.target.value.replace(/\D/g, "").slice(0, 9)) })} /><span className="mt-1 block text-sm text-muted-foreground">{hint}</span></label>
  );
  const seller: Seller = site.seller ?? { name: "", address: "", email: "", tax: "" };
  const sellerField = (key: keyof Seller, label: string, eg: string, max: number, type = "text") => (
    <label className="block"><span className="mb-1.5 block font-semibold">{label}</span><input type={type} maxLength={max} placeholder={eg} className="field" value={seller[key]} onChange={(e) => set({ seller: { ...seller, [key]: e.target.value } })} /></label>
  );
  return (
    <form className="space-y-6" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveSite(site).catch(() => null);
        if (r?.ok) setSite(r.data);
        // Another choice of languages changes every page, this one included.
        if (r?.ok && String(r.data.languages ?? locales) !== String(first.languages ?? locales)) return location.reload();
        toast(r?.ok ? "success" : "error", r ? (r.ok ? c.editor.saved : r.where?.startsWith("billing") ? s.badPay : r.where?.startsWith("season") ? s.badMoment : s.bad) : c.editor.failed);
      });
    }}>
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-2xl">{s.payment}</h2>
        <PayForm billing={billingOf(site)} onChange={(billing) => set({ billing })} hookup={hookup}>
        <div className="grid gap-5 sm:grid-cols-2">{money("price", s.price, rupiah(site.price))}{money("priceBefore", s.before, site.priceBefore ? rupiah(site.priceBefore) : s.beforeHint)}</div>
        <label className="block"><span className="mb-1.5 block font-semibold">{s.whatsapp}</span><input inputMode="tel" maxLength={24} placeholder={c.eg.whatsapp} className="field" value={site.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} /><span className="mt-1 block text-sm text-muted-foreground">{s.whatsappHint}</span></label>
        <label className="block"><span className="mb-1.5 block font-semibold">{s.instructions}</span><textarea rows={5} maxLength={2000} placeholder={c.eg.instructions} className="field py-2.5" value={site.instructions} onChange={(e) => set({ instructions: e.target.value })} /><span className="mt-1 block text-sm text-muted-foreground">{s.instructionsHint}</span></label>
        </PayForm>
      </section>
      <section id="seller" className="panel scroll-mt-24 space-y-5 p-5 sm:p-6">
        <div><h2 className="text-2xl">{s.seller}</h2><p className="mt-1 text-muted-foreground">{s.sellerHint}</p></div>
        <div className="grid gap-5 sm:grid-cols-2">{sellerField("name", s.sellerName, c.eg.sellerName, 80)}{sellerField("email", s.sellerEmail, c.eg.sellerEmail, 120, "email")}{sellerField("address", s.sellerAddress, c.eg.sellerAddress, 300)}{sellerField("tax", s.sellerTax, c.eg.sellerTax, 40)}</div>
      </section>
      <section id="languages" className="panel scroll-mt-24 space-y-4 p-5 sm:p-6">
        <div><h2 className="text-2xl">{s.languages}</h2><p className="mt-1 text-muted-foreground">{s.languagesHint}</p></div>
        <Segmented label={s.languages} value={site.languages?.length === 1 ? site.languages[0] : "both"} onChange={(v) => set({ languages: v === "both" ? [...locales] : [v as Locale] })} options={[{ value: "both", label: <><Flag locale="id" /><Flag locale="en" />{s.bothLanguages}</>, name: s.bothLanguages }, { value: "id", label: <><Flag locale="id" />Indonesia</>, name: "Indonesia" }, { value: "en", label: <><Flag locale="en" />English</>, name: "English" }]} />
      </section>
      <LangSwitch lang={lang} onChange={setLang} />
      <section id="season" className="panel scroll-mt-24 space-y-6 p-5 sm:p-6">
        <SeasonForm season={seasonOf(site)} onChange={(season) => set({ season })} lang={lang} today={today} runs={runs} />
      </section>
      <section id="promo" className="panel scroll-mt-24 space-y-5 p-5 sm:p-6">
        <div><h2 className="text-2xl">{s.promos}</h2><p className="mt-1 text-muted-foreground">{s.promosHint}</p></div>
        <Flow className="space-y-4" onMove={move}>
          {promos.map((p, i) => (
            <div key={keys[i] ?? i} className="space-y-4 rounded-md border border-border-strong p-4">
              <div className="flex items-center justify-between"><h3 className="font-bold">{fill(s.promo, { n: i + 1 })}</h3><Move at={i} count={promos.length} name={fill(s.promo, { n: i + 1 })} onMove={(by) => move(i, i + by)} onRemove={() => { setKeys(drop(keys, i)); set({ promos: drop(promos, i) }); }} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextL eg="promoTitle" label={s.promoTitle} lang={lang} max={80} value={p.title} onChange={(title) => setPromo(i, { title })} />
                <TextL eg="promoText" label={s.promoText} lang={lang} max={160} value={p.text} onChange={(text) => setPromo(i, { text })} />
                <TextL eg="promoButton" label={s.promoButton} lang={lang} max={40} value={p.button} onChange={(button) => setPromo(i, { button })} />
                <label className="block"><span className="mb-1.5 block font-semibold">{s.promoLink}</span><input className="field" maxLength={300} placeholder={c.eg.promoLink} value={p.href} onChange={(e) => setPromo(i, { href: e.target.value })} /></label>
              </div>
              <fieldset><legend className="mb-1.5 font-semibold">{s.promoColor}</legend><div className="flex flex-wrap gap-2">
                {covers.map((k) => <label key={k} className="cursor-pointer"><input type="radio" name={`promo-${keys[i] ?? i}`} value={k} checked={p.color === k} onChange={() => setPromo(i, { color: k })} aria-label={k} className="peer sr-only" /><span data-color={k} className={cn("cover block size-10 rounded-md outline-offset-2 peer-checked:outline-3 peer-checked:outline-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-primary")} /></label>)}
              </div></fieldset>
            </div>
          ))}
        </Flow>
        {promos.length < 6 && <Button type="button" variant="outline" onClick={() => { setKeys([...keys, Math.max(0, ...keys) + 1]); set({ promos: [...promos, { title: { id: "", en: "" }, text: { id: "", en: "" }, button: { id: "", en: "" }, href: "", color: "amber" }] }); }}><Plus aria-hidden="true" />{s.addPromo}</Button>}
      </section>
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-2xl">{s.legal}</h2>
        <TextL eg="privacy" label={s.privacy} lang={lang} rows={10} max={20000} hint={s.legalHint} value={site.privacy} onChange={(privacy) => set({ privacy })} />
        <TextL eg="terms" label={s.terms} lang={lang} rows={10} max={20000} hint={s.legalHint} value={site.terms} onChange={(terms) => set({ terms })} />
      </section>
      <div className="sticky bottom-16 z-20 flex items-center gap-4 rounded-lg border border-border-strong bg-surface p-3 shadow-lg lg:bottom-4"><Button size="lg" busy={pending}>{c.editor.save}</Button></div>
    </form>
  );
}
