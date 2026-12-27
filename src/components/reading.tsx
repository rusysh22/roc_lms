"use client";
import { ArrowRight, Check, Lightbulb, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Block, Locale } from "@/content/types";
import { useDraft } from "@/lib/draft";
import { completeReading } from "@/server/actions";
import type { Reward } from "@/server/progress";
import { isGroup, type ShortcutGroup, type ShortcutRow } from "@/content/shortcuts";
import { KeyTrainer } from "./key-trainer";
import { Lab } from "./lab";
import { useLocale } from "./locale";
import { toast, useNudge } from "./feedback";
import { Party } from "./party";
import { RewardLines } from "./reward";
import { Sheet } from "./sheet";
import { Badge, Button, Rich } from "./ui";

function Video({ id, title }: { id: string; title: string }) {
  const { t } = useLocale();
  const [on, setOn] = useState(false);
  // YouTube loads only after a click, which keeps the page light and private.
  return (
    <div className="mt-6 aspect-video overflow-hidden rounded-lg bg-navbar">
      {on ? (
        <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`} title={title} allow="autoplay; encrypted-media; fullscreen" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={`${t.lesson.video}: ${title}`} className="flex size-full flex-col items-center justify-center gap-3 font-semibold text-navbar-foreground hover:bg-navbar-hover"><Play aria-hidden="true" className="size-10" />{title}</button>
      )}
    </div>
  );
}

/** `keys` holds the shortcuts of this lesson only. */
export function Reading({ blocks, locale, keys = {} }: { blocks: Block[]; locale: Locale; keys?: Partial<Record<ShortcutGroup, ShortcutRow[]>> }) {
  return (
    <div className="mt-6 text-[1.0625rem] leading-8">
      {blocks.map((b, i) => {
        if (b.k === "h") return <h2 key={i} className="mt-9 text-2xl">{b.text[locale]}</h2>;
        if (b.k === "p") return <Rich key={i} className="mt-4" text={b.text[locale]} />;
        if (b.k === "video") return <Video key={i} id={b.youtubeId} title={b.title[locale]} />;
        if (b.k === "tip") return <div key={i} className="mt-6 flex gap-3 rounded-md bg-points-soft p-4"><Lightbulb aria-hidden="true" className="mt-1.5 size-5 shrink-0 text-points" /><Rich text={b.text[locale]} /></div>;
        if (b.k === "lab") return <Lab key={i} block={b} />;
        if (b.k === "keys") return isGroup(b.group) ? <div key={i} className="mt-7"><KeyTrainer group={b.group} rows={keys[b.group] ?? []} /></div> : null;
        return (
          <figure key={i} className="mt-6">
            <Sheet cells={b.cells} formats={b.formats} select={b.select} minCols={5} minRows={6} />
            <figcaption><Rich className="mt-2.5 text-[0.9375rem] leading-6 text-muted-foreground" text={b.caption[locale]} /></figcaption>
          </figure>
        );
      })}
    </div>
  );
}

type Next = { href: string; label: string };
export function Finished({ reward, next }: { reward: Reward; next: Next }) {
  const box = useNudge<HTMLDivElement>(true);
  return (
    <div ref={box} className="anim-rise mt-10 flex flex-wrap items-center justify-between gap-5 rounded-lg bg-primary-soft p-5" aria-live="polite">
      <RewardLines reward={reward} />
      <Button asChild size="lg" className="anim-beat max-sm:w-full"><Link href={next.href}>{next.label}<ArrowRight aria-hidden="true" /></Link></Button>
    </div>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** Always in view: the reading time left, and the way forward. Time stops while the tab is hidden. */
export function ReadBar({ course, lesson, next, done, minutes }: { course: string; lesson: string; next: Next; done: boolean; minutes: number }) {
  const { t } = useLocale();
  const router = useRouter();
  const total = minutes * 60;
  const [left, setLeft] = useState(done ? 0 : total);
  useDraft(`time:${course}/${lesson}`, left, (kept) => { if (!done) setLeft(Math.min(total, kept)); });
  const [reward, setReward] = useState<Reward | null>(null);
  const [party, setParty] = useState(false);
  const [pending, start] = useTransition();
  const running = left > 0 && !reward;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => { if (!document.hidden) setLeft((n) => Math.max(0, n - 1)); }, 1000);
    return () => clearInterval(timer);
  }, [running]);
  const finish = () => start(async () => {
    const r = await completeReading(course, lesson).catch(() => null);
    if (!r) return toast("error", t.practice.failed);
    setReward(r);
    // Plain lessons move on right away. Milestones get their own moment.
    if (r.levelUp || r.badges.length || r.crests.length || r.certificates.length) {
      setParty(true);
      return router.refresh();
    }
    if (r.points) toast("success", `+${r.points} ${t.points}`);
    router.push(next.href);
  });
  const share = total ? left / total : 0;
  return (
    <div data-dock="" className="sticky bottom-0 z-20 border-t border-border-strong bg-surface">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {done && !reward ? <Badge tone="ok" icon={Check}>{t.done}</Badge> : (
          <div className="flex items-center gap-3" role="timer" aria-label={running ? t.timer.left : t.timer.up}>
            <svg viewBox="0 0 44 44" aria-hidden="true" className="size-11 -rotate-90"><circle cx="22" cy="22" r="18" fill="none" strokeWidth="5" className="stroke-muted" /><circle cx="22" cy="22" r="18" fill="none" strokeWidth="5" pathLength="100" strokeDasharray={`${(1 - share) * 100} 100`} className="stroke-primary transition-[stroke-dasharray] duration-1000 ease-linear" /></svg>
            <p className="leading-tight"><span className="block text-xl font-bold tabular-nums">{running ? clock(left) : <Check aria-hidden="true" className="size-6 text-primary-text" />}</span><span className="text-sm font-medium text-muted-foreground max-sm:sr-only">{running ? t.timer.left : t.timer.up}</span></p>
          </div>
        )}
        {done || reward
          ? <Button asChild size="lg" className="anim-beat"><Link href={next.href}>{next.label}<ArrowRight aria-hidden="true" /></Link></Button>
          : <Button size="lg" variant={running ? "outline" : "primary"} className={running ? "" : "anim-beat"} busy={pending} onClick={finish}>{running ? t.timer.skip : t.lesson.finish}<ArrowRight aria-hidden="true" /></Button>}
      </div>
      {party && reward && <Party title={t.party.lesson} next={next} onClose={() => setParty(false)}><RewardLines reward={reward} /></Party>}
    </div>
  );
}
