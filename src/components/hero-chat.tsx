"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Crest } from "@/content/crests";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";
import { Medal } from "./medal";
import { mascot, Ninja } from "./ninja";
import { Button } from "./ui";
import { useViewer } from "./viewer";

type Key = "path" | "pivot" | "badge" | "keys" | "cert" | "price";
const paths: Record<Key, string> = { path: "courses", pivot: "courses/pivot-table", badge: "courses", keys: "shortcuts", cert: "courses/excel-dari-nol", price: "pricing" };
const shown: Crest[] = (["genin", "chunin", "jonin", "sensei"] as const).map((tier, i) => ({ tier, charm: (["kunai", "katana", "shuriken", "mask"] as const)[i], name: { id: tier, en: tier } }));

/** The ninja tells what the learning path holds. It moves on by itself until a visitor picks a question. */
export function HeroChat({ courses, cases, price, pivot }: { courses: number; cases: number; price: string | null; pivot: boolean }) {
  const { locale, t } = useLocale();
  const look = useViewer() ?? mascot;
  const c = t.landing.chat;
  const keys = (Object.keys(paths) as Key[]).filter((k) => k !== "pivot" || pivot);
  const [at, setAt] = useState<Key>("path");
  const [held, setHeld] = useState(false);
  const [n, setN] = useState(0);
  const [question, answer, link] = c.items[at];
  const text = fill(answer, { courses, cases, price: price ?? c.noPrice });
  const typed = n >= text.length;
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typed && (held || still)) return;
    const timer = setTimeout(() => {
      if (!typed) return setN(still ? text.length : n + 2);
      if (document.hidden) return;
      setN(0);
      setAt(keys[(keys.indexOf(at) + 1) % keys.length]);
    }, typed ? 4200 : n ? 22 : 650);
    return () => clearTimeout(timer);
  });
  return (
    <div className="grid items-end gap-4 lg:col-span-2 lg:grid-cols-[1fr_24rem] lg:gap-8">
      <div className="flex items-end gap-4 sm:gap-6">
        <Ninja look={look} alive className="size-18 rounded-lg shadow-lg sm:size-30" />
        <div className="relative min-w-0 flex-1 rounded-lg border-2 border-primary bg-surface p-4 shadow-xl sm:p-5">
          <span aria-hidden="true" className="absolute bottom-7 -left-2.5 size-4 rotate-45 border-2 border-t-0 border-r-0 border-primary bg-surface sm:bottom-12" />
          <p className="font-bold text-primary-text">{question}</p>
          <p className="mt-1 min-h-21 text-lg leading-7 font-medium">
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">{n ? <>{text.slice(0, n)}{!typed && <span className="anim-caret">|</span>}</> : <span className="chat-dots"><i /><i /><i /></span>}</span>
          </p>
          <div className="mt-3 flex items-end justify-between gap-3">
            <Button asChild variant="outline"><Link href={`/${locale}/${paths[at]}`}>{link}<ArrowRight aria-hidden="true" /></Link></Button>
            {at === "badge" && <span aria-hidden="true" className="-my-4 flex shrink-0 gap-1 max-md:hidden">{shown.map((x, i) => <span key={x.tier} className="anim-burst" style={{ animationDelay: `${400 + i * 220}ms` }}><Medal crest={x} className="w-18" /></span>)}</span>}
          </div>
        </div>
      </div>
      <div role="group" aria-label={c.label} className="grid grid-cols-2 gap-2">
        {keys.map((k) => (
          <button key={k} type="button" aria-pressed={at === k} onClick={() => { setHeld(true); setN(0); setAt(k); }}
            className={cn("min-h-12 rounded-md border-2 px-3 py-1.5 text-left leading-tight font-semibold transition-transform hover:-translate-y-0.5", at === k ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-surface hover:border-primary")}>{c.items[k][0]}</button>
        ))}
      </div>
    </div>
  );
}
