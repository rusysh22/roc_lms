"use client";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Cover } from "@/content/types";
import type { NinjaLook } from "@/content/ninja";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { Button } from "./ui";

/** The learner's ninja. A tap makes it vanish in smoke and return with another tip. */
export function Coach({ look, title, rank, lines, children }: { look: NinjaLook; title: string; rank: string; lines: string[]; children?: React.ReactNode }) {
  const { t } = useLocale();
  const [n, setN] = useState(0);
  return (
    <section className="cover night relative flex items-end gap-4 overflow-hidden rounded-lg px-5 pt-6 sm:gap-7 sm:px-8" data-color="forest">
      <span aria-hidden="true" className="moon" />
      <button type="button" onClick={() => setN((x) => x + 1)} aria-label={t.home.tap} title={t.home.tap} className="group relative w-26 shrink-0 sm:w-44">
        <span key={n} className={cn("block", n > 0 && "ninja-return")}><Ninja look={look} alive bare className="w-full rounded-none transition-transform group-hover:-translate-y-1" /></span>
        {n > 0 && <span key={`s${n}`} aria-hidden="true" className="smoke">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</span>}
      </button>
      <div className="relative mb-6 min-w-0 flex-1 rounded-lg rounded-bl-none bg-surface p-4 text-foreground shadow-lg sm:mb-8 sm:max-w-xl sm:p-5">
        <h1 className="text-2xl leading-tight sm:text-3xl">{title}</h1>
        <p className="font-bold text-primary-text">{rank}</p>
        <p key={n} aria-live="polite" className="anim-rise mt-2 min-h-12 text-[1.0625rem] font-medium">{lines[n % lines.length]}</p>
        {children && <div className="mt-2 flex flex-wrap gap-x-5">{children}</div>}
      </div>
    </section>
  );
}

export type Offer = { id: string; color: Cover; title: string; text: string; button: string; href: string; price?: string; before?: string };
/** Slides by itself and rests while someone looks at it. */
export function Offers({ items }: { items: Offer[] }) {
  const { t } = useLocale();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const many = items.length > 1;
  useEffect(() => {
    if (!many || held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setAt((n) => (n + 1) % items.length), 6500);
    return () => clearTimeout(timer);
  }, [at, held, many, items.length]);
  const go = (n: number) => setAt((n + items.length) % items.length);
  const arrow = "flex size-11 items-center justify-center rounded-md hover:bg-black/15";
  return (
    <section aria-label={t.home.offers} className="relative overflow-hidden rounded-lg" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="flex h-full transition-transform duration-500 ease-out" style={{ transform: `translateX(${-100 * at}%)` }}>
        {items.map((o, i) => (
          <div key={o.id} data-color={o.color} inert={i !== at} className={cn("cover flex w-full shrink-0 flex-col justify-between gap-6 p-6", many && "pb-16")}>
            <div>
              <h2 className="text-2xl leading-tight">{o.title}</h2>
              {o.text && <p className="mt-2 font-medium">{o.text}</p>}
              {o.price && <p className="mt-3 flex items-baseline gap-3 text-3xl font-bold">{o.price}{o.before && <s className="text-lg font-semibold opacity-85">{o.before}</s>}</p>}
            </div>
            <Button asChild variant="light" className="self-start"><Link href={o.href} target={o.href.startsWith("http") ? "_blank" : undefined}>{o.button}<ArrowRight aria-hidden="true" /></Link></Button>
          </div>
        ))}
      </div>
      {many && (
        <div data-color={items[at].color} className="absolute right-3 bottom-2 flex items-center gap-1 text-white data-[color=amber]:text-[#1d1400]">
          <button type="button" className={arrow} aria-label={t.home.prev} onClick={() => go(at - 1)}><ChevronLeft aria-hidden="true" className="size-5" /></button>
          <span className="font-bold tabular-nums">{at + 1} / {items.length}</span>
          <button type="button" className={arrow} aria-label={t.home.next} onClick={() => go(at + 1)}><ChevronRight aria-hidden="true" className="size-5" /></button>
        </div>
      )}
    </section>
  );
}
