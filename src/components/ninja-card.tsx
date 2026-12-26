"use client";
import { Award, Flame, LoaderCircle, Table2, Trophy } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rankAt } from "@/content/ninja";
import { fill } from "@/i18n/messages";
import { ninjaCard } from "@/server/actions";
import { Modal, toast } from "./feedback";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { Bar, Button } from "./ui";

type Card = NonNullable<Awaited<ReturnType<typeof ninjaCard>>>;
/** Opens someone's ninja card. Only shows what the leaderboard already shows, plus achievements. */
export function NinjaCardButton({ id, children, className, label }: { id: string; children: React.ReactNode; className?: string; label?: string }) {
  const { locale, t } = useLocale();
  const n = t.ninja;
  const [card, setCard] = useState<Card | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" aria-label={label} aria-busy={pending} title={n.card} className={className} onClick={() => start(async () => {
        const c = await ninjaCard(id, locale).catch(() => null);
        if (c) setCard(c); else toast("warning", n.hidden);
      })}>{children}{pending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}</button>
      {card && (
        <Modal label={`${n.card}: ${card.name}`} onClose={() => setCard(null)} className="overflow-hidden p-0 sm:p-0">
          <div data-color={card.look.bg} className="cover flex h-24 items-end" />
          <div className="px-6 pb-6">
            <Ninja look={card.look} alive className="-mt-16 size-32 rounded-lg border-4 border-surface shadow-lg" />
            <h2 className="mt-3 text-2xl leading-tight break-words">{card.name}</h2>
            <p className="mt-0.5 font-bold text-primary-text">{n.ranks[rankAt(card.level)]}</p>
            <p className="text-sm text-muted-foreground">{fill(n.since, { day: card.since })}</p>
            <div className="mt-4 flex items-center gap-3 font-bold"><span className="shrink-0">{t.dash.level} {card.level}</span><Bar value={card.ratio} label={t.dash.level} className="h-3 flex-1" /></div>
            <dl className="mt-5 grid grid-cols-4 overflow-hidden rounded-md border border-border-strong text-center">
              {([[Trophy, card.points, n.facts.points], [Table2, card.solved, n.facts.solved], [Award, card.badges, n.facts.badges], [Flame, card.streak, n.facts.streak]] as const).map(([Icon, v, l], i) => (
                <div key={l} className={`flex flex-col-reverse px-1 py-3 ${i ? "border-l border-border-strong" : ""}`}><dt className="text-xs font-semibold text-muted-foreground">{l}</dt><dd className="flex flex-col items-center gap-1 text-xl font-bold tabular-nums"><Icon aria-hidden="true" className="size-5 text-points" />{v}</dd></div>
              ))}
            </dl>
            {card.mine && <Button asChild className="mt-5 w-full"><Link href={`/${locale}/settings`} onClick={() => setCard(null)}>{n.edit}</Link></Button>}
          </div>
        </Modal>
      )}
    </>
  );
}
