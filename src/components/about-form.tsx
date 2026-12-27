"use client";
import { ArrowRight } from "lucide-react";
import { useState, useTransition } from "react";
import { askKeys, asks, cleanPhone, type About } from "@/content/about";
import type { NinjaLook } from "@/content/ninja";
import type { L } from "@/content/types";
import { saveAbout } from "@/server/actions";
import { Combo, Switch } from "./controls";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { Button } from "./ui";

/** One question at a time on the home page. Disappears after the last answer. */
export function AboutAsk({ about, look }: { about: About; look: NinjaLook }) {
  const { locale, t } = useLocale();
  const a = t.about;
  const [mine, setMine] = useState(about);
  const [thanks, setThanks] = useState(false);
  const [pending, start] = useTransition();
  const key = askKeys.find((k) => !mine[k]);
  const send = (next: About) => start(async () => {
    const r = await saveAbout(next).catch(() => null);
    if (!r?.ok) return toast("error", t.settings.failed);
    const all = { ...mine, ...next };
    setMine(all);
    if (!all.skip && !askKeys.some((k) => !all[k])) setThanks(true);
  });
  if (mine.skip || (!key && !thanks)) return null;
  return (
    <section aria-label={a.title} className="panel mt-5 flex items-start gap-4 p-5 sm:p-6">
      <Ninja look={look} alive className="size-16 sm:size-20" />
      <div className="min-w-0 flex-1">
        {!key ? <p className="anim-burst text-xl font-bold">{a.thanks}</p> : <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 key={key} className="anim-rise text-xl">{asks[key].title[locale]}</h2><p className="font-semibold text-muted-foreground tabular-nums">{askKeys.indexOf(key) + 1} / {askKeys.length}</p></div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {Object.entries<L>(asks[key].options).map(([v, name], i) => <li key={`${key}-${v}`} className="anim-rise" style={{ animationDelay: `${i * 30}ms` }}><button type="button" disabled={pending} onClick={() => send({ [key]: v })} className="min-h-11 rounded-md border-2 border-border-strong px-3.5 font-semibold transition-transform hover:-translate-y-0.5 hover:border-primary hover:bg-primary-soft">{name[locale]}</button></li>)}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">{a.why}<button type="button" disabled={pending} onClick={() => send({ skip: true })} className="link inline-flex min-h-11 items-center gap-1">{a.skip}<ArrowRight aria-hidden="true" className="size-4" /></button></p>
        </>}
      </div>
    </section>
  );
}

export function AboutForm({ about }: { about: About }) {
  const { locale, t } = useLocale();
  const a = t.about;
  const [v, setV] = useState({ ...Object.fromEntries(askKeys.map((k) => [k, about[k] ?? ""])), city: about.city ?? "", phone: about.phone ?? "", contact: Boolean(about.contact) } as Required<Omit<About, "skip">>);
  const [pending, start] = useTransition();
  const badPhone = v.contact && v.phone !== "" && !cleanPhone(v.phone);
  return (
    <form id="about" className="panel mt-5 scroll-mt-20 p-5 sm:p-6" onSubmit={(e) => {
      e.preventDefault();
      if (badPhone) return toast("error", a.badPhone);
      start(async () => {
        const r = await saveAbout(v).catch(() => null);
        toast(r?.ok ? "success" : "error", r?.ok ? t.settings.saved : t.settings.failed);
      });
    }}>
      <h2 className="text-xl">{a.title}</h2>
      <p className="mt-1 text-muted-foreground">{a.why}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {askKeys.map((k) => <Combo key={k} label={asks[k].short[locale]} value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} options={[{ value: "", label: a.empty }, ...Object.entries<L>(asks[k].options).map(([value, name]) => ({ value, label: name[locale] }))]} />)}
        <label className="block"><span className="mb-1.5 block font-semibold">{a.city}</span><input value={v.city} maxLength={60} placeholder={a.egCity} autoComplete="address-level2" onChange={(e) => setV({ ...v, city: e.target.value })} className="field" /></label>
      </div>
      <div className="mt-4"><Switch checked={v.contact} onChange={(contact) => setV({ ...v, contact })} label={a.contact} /></div>
      {v.contact && <label className="anim-rise mt-2 block max-w-sm"><span className="mb-1.5 block font-semibold">{a.phone}</span><input value={v.phone} inputMode="tel" autoComplete="tel" maxLength={24} aria-invalid={badPhone || undefined} placeholder={a.egPhone} onChange={(e) => setV({ ...v, phone: e.target.value })} className="field" />{badPhone && <span className="mt-1 block text-sm font-medium text-danger">{a.badPhone}</span>}</label>}
      <Button size="lg" busy={pending} className="mt-5 max-sm:w-full">{t.settings.save}</Button>
    </form>
  );
}
