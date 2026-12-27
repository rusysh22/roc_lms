"use client";
import { ArrowRight, Check, Eye, Keyboard, RotateCcw } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { groupNames, hits, isModifier, stepsOf, type Shortcut, type ShortcutGroup, type ShortcutRow } from "@/content/shortcuts";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { Bar, Button } from "./ui";
import { useViewer } from "./viewer";

const cap = "mono flex h-13 min-w-13 items-center justify-center rounded-md border-2 border-b-5 px-3 text-lg font-bold transition-all";
/** Keys to choose from on a phone: the right ones and a few others, always in the same mixed order. */
function choices(steps: string[][]) {
  const right = [...new Set(steps.flat())];
  const extra = ["Ctrl", "Shift", "Alt", "Enter", "F4", "D", "V", "S"].filter((k) => !right.includes(k)).slice(0, Math.max(2, 6 - right.length));
  return [...right, ...extra].sort((a, b) => ((a.charCodeAt(0) * 37 + a.length * 11) % 23) - ((b.charCodeAt(0) * 37 + b.length * 11) % 23));
}

/** Asks for one shortcut after another. Listens to the real keyboard, or to taps on phones. */
export function KeyTrainer({ group, rows }: { group: ShortcutGroup; rows: ShortcutRow[] }) {
  const { locale, t } = useLocale();
  const k = t.keys;
  const look = useViewer() ?? mascot;
  const list = rows.filter((x): x is Shortcut => !x.solo && x.keys !== null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState(0);
  const [taps, setTaps] = useState<string[]>([]);
  const [wrong, setWrong] = useState({ n: 0, text: "" });
  const [open, setOpen] = useState(false);
  const [right, setRight] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const item = list[at];
  const steps = item ? stepsOf(item.keys) : [];
  const won = item && step >= steps.length;

  const advance = () => {
    setTaps([]);
    if (step + 1 >= steps.length && !open) setRight((n) => n + 1);
    setStep(step + 1);
  };
  const miss = (text: string) => { setWrong((w) => ({ n: w.n + 1, text })); setTaps([]); setStep(0); };
  const press = useEffectEvent((e: KeyboardEvent) => {
    if (!on || !item) return;
    if (e.key === "Escape") return setOn(false);
    if (e.key === "Tab") return;
    // The browser must not save, print, or bookmark while someone practises.
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat || won) return;
    if (hits(steps[step], e)) return advance();
    if (isModifier(e.key)) return;
    miss([e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean).join(" + "));
  });
  useEffect(() => {
    if (!on) return;
    const down = (e: KeyboardEvent) => press(e);
    // Letting go of Alt would move the focus to the browser menu.
    const up = (e: KeyboardEvent) => { if (e.key === "Alt") e.preventDefault(); };
    addEventListener("keydown", down, true);
    addEventListener("keyup", up, true);
    return () => { removeEventListener("keydown", down, true); removeEventListener("keyup", up, true); };
  }, [on]);
  const next = useEffectEvent(() => { setAt(at + 1); setStep(0); setOpen(false); setTaps([]); setWrong({ n: 0, text: "" }); });
  useEffect(() => {
    if (!won) return;
    const timer = setTimeout(() => next(), 950);
    return () => clearTimeout(timer);
  }, [won, at]);
  const tap = (key: string) => {
    if (won) return;
    const now = taps.includes(key) ? taps.filter((x) => x !== key) : [...taps, key];
    if (now.some((x) => !steps[step].includes(x))) return miss(now.join(" + "));
    if (now.length === steps[step].length) return advance();
    setTaps(now);
  };
  const begin = () => { setOn(true); setAt(0); setStep(0); setRight(0); setOpen(false); setWrong({ n: 0, text: "" }); box.current?.focus({ preventScroll: true }); };

  return (
    <div ref={box} tabIndex={-1} data-keys={group} className="overflow-hidden rounded-lg border-2 border-foreground bg-surface text-[0.9375rem] leading-6 outline-none">
      <div className="flex items-center gap-3 bg-foreground px-4 py-2.5 text-background"><Keyboard aria-hidden="true" className="size-6" /><h3 className="flex-1 text-base">{k.trainer}: {groupNames[group].title[locale]}</h3>{on && item && <span className="font-bold tabular-nums">{at + 1} / {list.length}</span>}</div>
      {on && <Bar value={(at + (won ? 1 : 0)) / list.length} label={k.trainer} className="h-1.5 rounded-none" />}
      <div className="flex min-h-72 flex-col items-center justify-center gap-5 p-5 text-center" aria-live="polite">
        {!on || !item ? (
          <>
            <Ninja look={look} alive className="size-24 rounded-lg" />
            {on ? <p className="anim-burst text-2xl font-bold">{fill(k.score, { n: right, total: list.length })}</p> : <p className="max-w-sm text-lg font-medium">{groupNames[group].about[locale]}</p>}
            <Button type="button" size="lg" onClick={begin} className="anim-beat">{on ? <><RotateCcw aria-hidden="true" />{k.again}</> : <>{k.start}<ArrowRight aria-hidden="true" /></>}</Button>
          </>
        ) : (
          <>
            <p key={at} className="anim-rise text-2xl leading-tight font-bold text-balance">{item.what[locale]}</p>
            <div key={`w${wrong.n}`} className={cn("flex flex-wrap items-center justify-center gap-x-4 gap-y-2", wrong.n > 0 && !won && "anim-shake")}>
              {steps.map((keys, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {keys.map((key) => {
                    const done = i < step || (i === step && taps.includes(key));
                    return <kbd key={key} className={cn(cap, done ? "anim-pop translate-y-0.5 border-on border-b-2 bg-on text-primary-foreground" : open ? "border-border-strong bg-surface-2" : "border-dashed border-border-strong text-transparent")}>{done || open ? key : "?"}</kbd>;
                  })}
                </span>
              ))}
            </div>
            <p className={cn("min-h-6 font-semibold", won ? "text-on-text" : "text-danger")}>{won ? <span className="anim-burst inline-flex items-center gap-1.5"><Check aria-hidden="true" className="size-5" strokeWidth={3} />{k.right}</span> : wrong.text && fill(k.wrong, { keys: wrong.text })}</p>
            <div className="flex flex-wrap justify-center gap-2 lg:hidden">{choices(steps).map((key) => <button key={key} type="button" aria-pressed={taps.includes(key)} onClick={() => tap(key)} className={cn(cap, "border-border-strong bg-surface-2 active:translate-y-1 active:border-b-2 aria-pressed:border-on aria-pressed:bg-on-soft")}>{key}</button>)}</div>
            <div className="flex items-center gap-2"><p className="text-sm text-muted-foreground max-lg:hidden">{steps.length > 1 ? k.hintSteps : k.hintPress}</p>{!open && !won && <Button type="button" variant="ghost" onClick={() => setOpen(true)}><Eye aria-hidden="true" />{k.reveal}</Button>}</div>
          </>
        )}
      </div>
    </div>
  );
}
