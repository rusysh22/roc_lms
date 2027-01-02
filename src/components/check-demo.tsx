"use client";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { demos } from "@/content/demos";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { evaluateSheet, formatValue } from "@/lib/sheet/engine";
import { grade } from "@/lib/sheet/grade";
import { addr, colName, parseAddr } from "@/lib/sheet/parser";
import { useLocale } from "./locale";
import { pulse } from "./pulse";
import { Steps } from "./showcase";
import { Button, Rich } from "./ui";

/** Runs the real grader on typical answers. The question changes by itself until someone answers. */
export function CheckDemo() {
  const { locale, t } = useLocale();
  const [at, setAt] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const d = demos[at];
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => setAt((n) => (n + 1) % demos.length), 7000);
    return () => clearTimeout(timer);
  }, [at, held]);
  const go = (n: number) => { setHeld(true); setAt(n % demos.length); setChoice(null); };
  const answer = choice === null ? "" : d.options[choice];
  const result = grade({ cells: d.cells, solution: { [d.target]: d.options[d.answer] }, requires: d.requires, vary: d.vary }, { [d.target]: answer });
  const cell = result.cells[0];
  const format = d.formats?.[d.target];
  const show = (v: typeof cell.got) => `\`${formatValue(v, format, locale) || '""'}\``;
  const text = cell.reason
    ? `\`${d.target}\` ${fill(t.practice.reasons[cell.reason], { got: show(cell.got), expected: show(cell.expected) })}`
    : result.missing.length ? fill(t.practice.missing, { names: result.missing.map((m) => `\`${m}\``).join(", ") }) : "";
  const value = evaluateSheet({ ...d.cells, ...(answer && { [d.target]: answer }) });
  const spots = [...Object.keys(d.cells), d.target].map((k) => parseAddr(k)!);
  const cols = Math.max(...spots.map((p) => p.c)) + 1;
  return (
    <div className="mt-8" onPointerDownCapture={() => setHeld(true)} onFocusCapture={() => setHeld(true)}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1"><Rich className="text-lg font-semibold" text={d.task[locale]} /><Steps at={at} onPick={go} label={t.landing.question} /></div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
        <div key={at} className="anim-rise self-start overflow-x-auto">
          <table className="w-full border-collapse text-[0.9375rem] tabular-nums">
            <thead><tr className="h-7 bg-grid-head text-xs text-muted-foreground"><th className="w-10 border" />{Array.from({ length: cols }, (_, c) => <th key={c} scope="col" className="border font-medium">{colName(c)}</th>)}</tr></thead>
            <tbody>
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <tr key={r} className="h-9">
                  <th scope="row" className="mono border bg-grid-head text-xs font-normal text-muted-foreground">{r + 1}</th>
                  {Array.from({ length: cols }, (_, c) => {
                    const id = addr(c, r);
                    const v = value(id);
                    return <td key={c} className={cn("border px-3 whitespace-pre", r === 0 && "font-semibold", typeof v === "number" && "text-right", id === d.target && "font-bold outline-2 -outline-offset-2 outline-primary", id === d.target && choice !== null && (result.ok ? "bg-primary-soft" : "bg-danger-soft"))}>{formatValue(v, d.formats?.[id], locale)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <div role="radiogroup" aria-label={d.title[locale]} className="grid gap-2">
            {d.options.map((o, i) => (
              <button key={o} type="button" role="radio" aria-checked={choice === i} onClick={() => { setChoice(i); if (choice === null) pulse(true); }} className={cn("mono min-h-12 rounded-md border border-border-strong px-4 text-left text-sm break-all transition-colors hover:border-foreground", choice === i && (result.ok ? "border-primary bg-primary-soft" : "border-danger bg-danger-soft"))}>{o}</button>
            ))}
          </div>
          <div aria-live="polite" className="mt-5 min-h-28">
            {choice !== null && (
              <div key={choice} className="anim-rise">
                <p className={cn("flex items-center gap-2 text-lg font-bold", result.ok ? "text-primary-text" : "text-danger")}>{result.ok ? <Check aria-hidden="true" className="size-5" /> : <CircleAlert aria-hidden="true" className="size-5" />}{result.ok ? t.practice.right : t.practice.wrong}</p>
                {text && <Rich className="mt-1" text={text} />}
                {result.ok && <Button className="anim-beat mt-3" onClick={() => go(at + 1)}>{t.landing.another}<ArrowRight aria-hidden="true" /></Button>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
