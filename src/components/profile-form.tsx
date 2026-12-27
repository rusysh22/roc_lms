"use client";
import { Dices, KeyRound, Lock, ShieldCheck, Sprout, Tag } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { fix, gearLevel, packNinja, partNames, parts, rankAt, type NinjaLook, type Part } from "@/content/ninja";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { saveProfile } from "@/server/actions";
import { Segmented, Switch } from "./controls";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { NinjaCardButton } from "./ninja-card";
import { Badge, Button } from "./ui";

export function ProfileForm({ user, look: first, level }: { user: { id: string; name: string; email: string; board: boolean; festive: boolean; admin: boolean; premium: boolean; until?: string }; look: NinjaLook; level: number }) {
  const { locale, t } = useLocale();
  const [s, n] = [t.settings, t.ninja];
  const [look, setLook] = useState(first);
  const [part, setPart] = useState<Part>("mask");
  const [name, setName] = useState(user.name);
  const [board, setBoard] = useState(user.board);
  const [festive, setFestive] = useState(user.festive);
  const [pending, start] = useTransition();
  const open = (gear: NinjaLook["gear"]) => user.admin || level >= gearLevel[gear];
  const random = () => {
    const one = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
    setLook(fix({ ...(Object.fromEntries(partNames.map((p) => [p, one(parts[p])])) as NinjaLook), gear: one(parts.gear.filter(open)) }));
  };
  const upcoming = parts.gear.map((g) => gearLevel[g]).find((l) => l > level);
  return (
    <form className="grid items-start gap-5 *:min-w-0 lg:grid-cols-[20rem_1fr]" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveProfile({ name, board, festive, avatar: packNinja(look) }).catch(() => null);
        toast(r?.ok ? "success" : "error", r?.ok ? s.saved : s.failed);
      });
    }}>
      <section className="panel overflow-hidden lg:sticky lg:top-6">
        <div data-color={look.bg} className="cover flex justify-center pt-8"><Ninja key={packNinja(look)} look={look} alive bare className="anim-pop size-52 rounded-none" /></div>
        <div className="space-y-4 p-5">
          <div><p className="text-2xl leading-tight font-bold break-words">{name || user.name}</p><p className="font-bold text-primary-text">{n.ranks[rankAt(level)]}, {t.dash.level.toLowerCase()} {level}</p></div>
          <p className="text-sm font-medium text-muted-foreground">{upcoming && !user.admin ? fill(n.nextGear, { n: upcoming }) : n.allGear}</p>
          <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" onClick={random}><Dices aria-hidden="true" />{n.random}</Button><NinjaCardButton id={user.id} className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-border-strong font-semibold hover:border-foreground">{n.card}</NinjaCardButton></div>
        </div>
      </section>
      <div className="space-y-5">
        <section className="panel p-5 sm:p-6">
          <h2 className="mb-4 text-xl">{n.title}</h2>
          <Segmented label={n.title} value={part} onChange={setPart} options={partNames.map((p) => ({ value: p, label: n.parts[p] }))} />
          <div role="radiogroup" aria-label={n.parts[part]} className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {parts[part].map((v, i) => {
              const locked = part === "gear" && !open(v as NinjaLook["gear"]);
              const text = locked ? fill(n.locked, { n: gearLevel[v as NinjaLook["gear"]] }) : `${n.parts[part]}: ${fill(n.option, { n: i + 1 })}`;
              return (
                <button key={v} type="button" role="radio" aria-checked={look[part] === v} aria-label={text} title={text} disabled={locked} onClick={() => setLook({ ...look, [part]: v })}
                  className={cn("relative overflow-hidden rounded-md outline-offset-2 transition-transform hover:-translate-y-0.5 aria-checked:outline-3 aria-checked:outline-primary disabled:cursor-not-allowed")}>
                  <Ninja look={{ ...look, [part]: v }} className={cn("size-full", locked && "opacity-35 grayscale")} />
                  {locked && <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-sm font-bold"><Lock aria-hidden="true" className="size-6" />{t.dash.level} {gearLevel[v as NinjaLook["gear"]]}</span>}
                </button>
              );
            })}
          </div>
        </section>
        <section className="panel space-y-5 p-5 sm:p-6">
          <label className="block"><span className="mb-1.5 block font-semibold">{s.name}</span><input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required autoComplete="name" placeholder={t.auth.eg.name} className="field" /><span className="mt-1 block text-sm text-muted-foreground">{s.nameHint}</span></label>
          <div className="flex flex-col items-start"><Switch checked={board} onChange={setBoard} label={s.board} /><Switch checked={festive} onChange={setFestive} label={t.mood.setting} /></div>
          <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
            <div><dt className="mb-1 text-sm text-muted-foreground">{s.email}</dt><dd className="font-semibold break-all">{user.email}</dd></div>
            <div><dt className="mb-1 text-sm text-muted-foreground">{s.access}</dt><dd className="flex flex-wrap items-center gap-3">
              {user.admin ? <Badge tone="info" icon={ShieldCheck}>{n.owner}</Badge> : user.premium ? <><Badge tone="ok" icon={KeyRound}>{s.fullAccess}</Badge>{user.until && <span className="font-medium">{fill(t.pricing.until, { date: user.until })}</span>}</> : <><Badge tone="off" icon={Sprout}>{s.freeAccess}</Badge><Link className="link inline-flex items-center gap-1.5" href={`/${locale}/pricing`}><Tag aria-hidden="true" className="size-4" />{t.practice.lockedCta}</Link></>}
            </dd></div>
          </dl>
          <Button size="lg" busy={pending} className="max-sm:w-full">{s.save}</Button>
        </section>
      </div>
    </form>
  );
}
