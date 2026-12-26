"use client";
import { useState, useTransition } from "react";
import type { Locale, SiteData } from "@/content/types";
import { rupiah } from "@/lib/pricing";
import { saveSite } from "@/server/cms-actions";
import { toast } from "../feedback";
import { Button } from "../ui";
import { LangSwitch, TextL, useCms } from "./fields";

export function SiteForm({ site: first }: { site: SiteData }) {
  const { c } = useCms();
  const s = c.site;
  const [site, setSite] = useState(first);
  const [lang, setLang] = useState<Locale>("id");
  const [pending, start] = useTransition();
  const set = (v: Partial<SiteData>) => { setSite((x) => ({ ...x, ...v })); };
  const money = (key: "price" | "priceBefore", label: string, hint: string) => (
    <label className="block"><span className="mb-1.5 block font-semibold">{label}</span><input inputMode="numeric" className="field text-lg font-bold" value={site[key] || ""} placeholder="0" onChange={(e) => set({ [key]: Number(e.target.value.replace(/\D/g, "").slice(0, 9)) })} /><span className="mt-1 block text-sm text-muted-foreground">{hint}</span></label>
  );
  return (
    <form className="space-y-6" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveSite(site).catch(() => null);
        if (r?.ok) setSite(r.data);
        toast(r?.ok ? "success" : "error", r ? (r.ok ? c.editor.saved : s.bad) : c.editor.failed);
      });
    }}>
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-2xl">{s.payment}</h2>
        <div className="grid gap-5 sm:grid-cols-2">{money("price", s.price, rupiah(site.price))}{money("priceBefore", s.before, site.priceBefore ? rupiah(site.priceBefore) : s.beforeHint)}</div>
        <label className="block"><span className="mb-1.5 block font-semibold">{s.whatsapp}</span><input inputMode="tel" maxLength={24} className="field" value={site.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} /><span className="mt-1 block text-sm text-muted-foreground">{s.whatsappHint}</span></label>
        <label className="block"><span className="mb-1.5 block font-semibold">{s.instructions}</span><textarea rows={5} maxLength={2000} className="field py-2.5" value={site.instructions} onChange={(e) => set({ instructions: e.target.value })} /><span className="mt-1 block text-sm text-muted-foreground">{s.instructionsHint}</span></label>
      </section>
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-2xl">{s.legal}</h2>
        <LangSwitch lang={lang} onChange={setLang} />
        <TextL label={s.privacy} lang={lang} rows={10} max={20000} hint={s.legalHint} value={site.privacy} onChange={(privacy) => set({ privacy })} />
        <TextL label={s.terms} lang={lang} rows={10} max={20000} hint={s.legalHint} value={site.terms} onChange={(terms) => set({ terms })} />
      </section>
      <div className="sticky bottom-16 z-20 flex items-center gap-4 rounded-lg border border-border-strong bg-surface p-3 shadow-lg lg:bottom-4"><Button size="lg" busy={pending}>{c.editor.save}</Button></div>
    </form>
  );
}
