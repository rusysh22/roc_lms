"use client";
import { Award, ScrollText, TrendingUp, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { badges } from "@/content/badges";
import { fill } from "@/i18n/messages";
import type { Reward } from "@/server/progress";
import { useLocale } from "./locale";
import { Medal } from "./medal";

export function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const p = still ? 1 : Math.min(1, (now - start) / 800);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span className="tabular-nums">{n}</span>;
}

export function RewardLines({ reward }: { reward: Reward }) {
  const { locale, t } = useLocale();
  const line = "flex items-center gap-2 [&_svg]:size-4.5 [&_svg]:shrink-0";
  return (
    <div className="space-y-1.5" data-testid="reward">
      {reward.crests.map((c) => <div key={c.name.id} className="flex flex-col items-center gap-1 pb-3 text-center"><Medal crest={c} className="medal-won w-40" label={`${t.reward.course}: ${c.name[locale]}`} /><p className="text-xl leading-tight font-bold">{c.name[locale]}</p></div>)}
      {reward.points > 0 && <p className={`${line} font-bold text-points`}><Trophy aria-hidden="true" /><span>+<CountUp to={reward.points} /> {t.points}</span></p>}
      {reward.levelUp && <p className={line}><TrendingUp aria-hidden="true" />{fill(t.reward.levelUp, { n: reward.levelUp })}</p>}
      {reward.badges.map((id) => {
        const b = badges.find((x) => x.id === id);
        return b && <p key={id} className={line}><Award aria-hidden="true" />{t.reward.badge}: {b.title[locale]}</p>;
      })}
      {reward.certificates.map((code) => <p key={code} className={line}><ScrollText aria-hidden="true" />{t.reward.certificate}. <Link className="link" href={`/${locale}/certificate/${code}`}>{t.reward.open}</Link></p>)}
    </div>
  );
}
