"use client";
import { CalendarHeart, Plus } from "lucide-react";
import { useState } from "react";
import { mascot } from "@/components/ninja";
import { festiveOn, looks, seasons, type Festive, type Look, type Moment, type SeasonData } from "@/content/seasons";
import type { Locale } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { formatDay } from "@/lib/day";
import { Combo, Segmented, Switch } from "../controls";
import { Flow, shift } from "../flow";
import { Ninja } from "../ninja";
import { Garland } from "../season";
import { Badge, Button, Logo } from "../ui";
import { drop, Move, put, TextL, useCms } from "./fields";

export type Runs = Record<Look, { from: string; to: string } | null>;
/** A cut of the real sidebar, in its real colours. */
function Preview({ look, title, className }: { look?: Look; title: string; className?: string }) {
  return (
    <div data-season={look} className={cn("w-64 max-w-full overflow-hidden rounded-md bg-navbar text-left text-navbar-foreground", className)}>
      <div className="px-4 pt-4 pb-2"><Logo /></div>
      {look && <Garland look={look} count={8} />}
      <div aria-hidden="true" className="mx-3 my-2.5 h-3 rounded-sm bg-accent" />
      {look && <div className="flex items-center gap-3 px-3 pb-3"><Ninja look={mascot} hat={look} alive bare className="size-14 rounded-none" /><p className="min-w-0 text-[1.0625rem] leading-tight font-bold">{title}</p></div>}
    </div>
  );
}

export function SeasonForm({ season: s, onChange, lang, today, runs }: { season: SeasonData; onChange: (s: SeasonData) => void; lang: Locale; today: string; runs: Runs }) {
  const { c, locale } = useCms();
  const t = c.season;
  const [keys, setKeys] = useState(() => s.moments.map((_, i) => i));
  const set = (v: Partial<SeasonData>) => onChange({ ...s, ...v });
  const day = (d: string) => formatDay(new Date(d), locale);
  const now: Festive = festiveOn(s, today);
  const setMoment = (i: number, v: Partial<Moment>) => set({ moments: put(s.moments, i, { ...s.moments[i], ...v }) });
  const move = (from: number, to: number) => { setKeys(shift(keys, from, to)); set({ moments: shift(s.moments, from, to) }); };
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 space-y-4">
          <div><h2 className="text-2xl">{t.title}</h2><p className="mt-1 text-muted-foreground">{t.hint}</p></div>
          <Segmented label={t.mode} value={s.mode} onChange={(mode) => set({ mode })} options={(["off", "auto", "pick"] as const).map((v) => ({ value: v, label: t.modes[v] }))} />
        </div>
        <div className="max-sm:w-full"><p className="mb-1.5 font-semibold">{t.now}: {now ? seasons[now.look].name[locale] : t.none}</p><Preview key={now?.look ?? "none"} look={now?.look} title={now?.title[locale] ?? ""} className="anim-pop border border-border-strong" /></div>
      </div>
      {s.mode === "pick" && (
        <fieldset><legend className="mb-2 font-semibold">{t.choose}</legend>
          <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {looks.map((l) => (
              <label key={l} className="cursor-pointer"><input type="radio" name="season" className="peer sr-only" checked={s.pick === l} onChange={() => set({ pick: l })} aria-label={seasons[l].name[locale]} />
                <span className="block rounded-lg border-2 border-transparent p-1 peer-checked:border-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-primary"><Preview look={l} title={seasons[l].greeting[locale]} className="w-full" /><span className="block px-1 pt-1.5 font-semibold">{seasons[l].name[locale]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {s.mode === "auto" && (
        <>
          <div>
            <h3 className="mb-1 text-lg">{t.calendar}</h3>
            <ul className="divide-y">
              {[...looks].sort((x, y) => (runs[x]?.from ?? "9").localeCompare(runs[y]?.from ?? "9")).map((l) => {
                const on = !s.skip.includes(l);
                return (
                  <li key={l} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                    <Switch checked={on} onChange={(yes) => set({ skip: yes ? s.skip.filter((x) => x !== l) : [...s.skip, l] })} label={seasons[l].name[locale]} hint={runs[l] ? fill(t.range, { from: day(runs[l].from), to: day(runs[l].to) }) : undefined} />
                    <div className="flex items-center gap-3">{now?.look === l && on && <Badge tone="ok" icon={CalendarHeart}>{t.now}</Badge>}<span data-season={l} aria-hidden="true" className="w-32 overflow-hidden rounded-md bg-navbar pt-1 max-sm:hidden"><Garland look={l} count={4} /></span></div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="space-y-4">
            <div><h3 className="text-lg">{t.own}</h3><p className="text-muted-foreground">{t.ownHint}</p></div>
            <Flow className="space-y-4" onMove={move}>
              {s.moments.map((m, i) => (
                <div key={keys[i] ?? i} className="space-y-4 rounded-md border border-border-strong p-4">
                  <div className="flex items-center justify-between"><h4 className="font-bold">{fill(t.item, { n: i + 1 })}</h4><Move at={i} count={s.moments.length} name={fill(t.item, { n: i + 1 })} onMove={(by) => move(i, i + by)} onRemove={() => { setKeys(drop(keys, i)); set({ moments: drop(s.moments, i) }); }} /></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Combo label={t.look} value={m.look} onChange={(v) => setMoment(i, { look: v as Look })} options={looks.map((l) => ({ value: l, label: seasons[l].name[locale] }))} />
                    <TextL eg="moment" label={t.name} lang={lang} max={40} value={m.title} onChange={(title) => setMoment(i, { title })} />
                    <label className="block"><span className="mb-1.5 block font-semibold">{t.from}</span><input type="date" required className="field" value={m.from} onChange={(e) => setMoment(i, { from: e.target.value })} /></label>
                    <label className="block"><span className="mb-1.5 block font-semibold">{t.to}</span><input type="date" required min={m.from} className="field" value={m.to} onChange={(e) => setMoment(i, { to: e.target.value })} /></label>
                  </div>
                </div>
              ))}
            </Flow>
            {s.moments.length < 12 && <Button type="button" variant="outline" onClick={() => { setKeys([...keys, Math.max(0, ...keys) + 1]); set({ moments: [...s.moments, { look: "newyear", title: { id: "", en: "" }, from: today, to: today }] }); }}><Plus aria-hidden="true" />{t.add}</Button>}
          </div>
        </>
      )}
    </>
  );
}
