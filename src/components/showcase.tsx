"use client";
import { useEffect, useState } from "react";
import { demos } from "@/content/demos";
import { cn } from "@/lib/cn";
import { evaluateSheet, formatValue } from "@/lib/sheet/engine";
import { fill } from "@/i18n/messages";
import { useLocale } from "./locale";
import { Sheet } from "./sheet";

/** A live sheet that types one formula after another until the visitor takes over. */
export function Showcase({ className, bare }: { className?: string; bare?: boolean }) {
  const { locale, t } = useLocale();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const d = demos[at];
  const formula = d.options[d.answer];
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => setAt((n) => (n + 1) % demos.length), 1700 + formula.length * 110 + 3400);
    return () => clearTimeout(timer);
  }, [at, held, formula]);
  const hold = () => setHeld(true);
  return (
    <div className={className} onPointerDownCapture={hold} onKeyDownCapture={hold}>
      <Sheet key={at} className="h-88 text-foreground shadow-[0_24px_60px_-24px_rgb(11_46_27/0.55)]" cells={d.cells} formats={d.formats} select={d.target} minCols={5} minRows={9} demo={held ? undefined : { cell: d.target, formula }} />
      <div className="mt-3 flex min-h-11 items-center justify-between gap-4">
        <p className={cn("w-fit font-semibold", !bare && "bg-surface px-1")}>{d.title[locale]}</p>
        <Steps at={at} onPick={(n) => { hold(); setAt(n); }} label={t.landing.question} />
      </div>
    </div>
  );
}
export function Steps({ at, onPick, label }: { at: number; onPick: (n: number) => void; label: string }) {
  return (
    <div className="flex shrink-0">
      {demos.map((_, i) => <button key={i} type="button" onClick={() => onPick(i)} aria-label={fill(label, { n: i + 1 })} aria-pressed={i === at} className="group flex h-11 w-7 items-center justify-center"><span className="h-3 w-5 border-2 border-current/50 transition-colors group-hover:border-current group-aria-pressed:border-primary group-aria-pressed:bg-primary" /></button>)}
    </div>
  );
}

/** Small screens: one formula bar and its result, light enough to sit above a form. */
export function MiniShowcase() {
  const { locale } = useLocale();
  const [at, setAt] = useState(0);
  const [n, setN] = useState(0);
  const d = demos[at];
  const formula = d.options[d.answer];
  const finished = n >= formula.length;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const once = setTimeout(() => setN(formula.length));
      return () => clearTimeout(once);
    }
    const timer = setTimeout(() => {
      if (!finished) return setN(n + 1);
      setN(0);
      setAt((at + 1) % demos.length);
    }, finished ? 2600 : 75);
    return () => clearTimeout(timer);
  }, [n, finished, at, formula]);
  const result = formatValue(evaluateSheet({ ...d.cells, [d.target]: formula })(d.target), d.formats?.[d.target], locale);
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-md border-2 border-accent bg-surface text-foreground shadow-xl">
      <p className="flex border-b text-sm font-semibold"><span className="mono w-11 border-r bg-grid-head py-1.5 text-center text-xs leading-5">{d.target}</span><span className="truncate px-2.5 py-1.5">{d.title[locale]}</span></p>
      <p className="mono h-8 truncate px-2.5 text-xs leading-8">{formula.slice(0, n)}{!finished && <span className="anim-caret">|</span>}</p>
      <p className={cn("h-9 px-2.5 text-lg leading-9 font-bold transition-colors", finished ? "bg-primary-soft text-primary-text" : "text-transparent")}>{finished ? result : "0"}</p>
    </div>
  );
}
