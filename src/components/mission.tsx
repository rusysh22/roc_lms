"use client";
import { ArrowUpRight, Check, Eye, EyeOff, Lightbulb, Lock, Sigma, Target, X } from "lucide-react";
import Link from "next/link";
import type { L, Level, TopicId } from "@/content/types";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { functionsIn } from "@/lib/sheet/parser";
import type { Cells } from "@/lib/sheet/engine";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import type { PublicExercise } from "./practice";
import { Rich } from "./ui";

const rank: Record<Level, number> = { easy: 1, medium: 2, hard: 3, case: 4 };
const colors: Record<TopicId, string> = { basic: "green", stats: "blue", conditional: "teal", logic: "red", lookup: "forest", text: "amber", numdate: "blue" };
const Star = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-6", !on && "opacity-30")}><path fill="currentColor" fillRule="evenodd" d="M12 0l3 8 1 0 8 4-8 3-1 1-3 8-3-8-1-1-8-3 8-4 1 0zM12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4z" /></svg>;

/** The exercise as a mission: how hard, what it pays, what to fill, and which moves it needs. */
export function Mission({ exercise: ex, cells, marks, points, solved, hints, attempts, signedIn, onHint, onSolution, onCell }: {
  exercise: PublicExercise; cells: Cells; marks?: Record<string, "ok" | "bad">; points: number; solved: boolean; hints: L[]; attempts: number; signedIn: boolean;
  onHint: () => void; onSolution: () => void; onCell: (cell: string) => void;
}) {
  const { locale, t } = useLocale();
  const p = t.practice;
  const filled = ex.targets.filter((c) => (cells[c] ?? "") !== "").length;
  const used = new Set(ex.targets.flatMap((c) => functionsIn(cells[c] ?? "")));
  const canSolve = signedIn && (solved || attempts >= 3);
  const state = (c: string) => marks?.[c] ?? ((cells[c] ?? "") !== "" ? "full" : "wait");
  return (
    <div className="stagger space-y-4">
      <header data-color={colors[ex.topic]} className="cover overflow-hidden rounded-lg">
        <div className="p-4 pb-3.5"><p className="text-sm font-semibold">{t.topics[ex.topic]}</p><h1 className="mt-0.5 text-2xl leading-tight">{ex.title[locale]}</h1></div>
        <dl className="grid grid-cols-2 bg-black/25 text-white">
          <div className="flex flex-col-reverse justify-end px-4 py-2.5"><dt className="text-sm font-semibold">{t.levels[ex.level]}</dt><dd className="flex h-7 items-center gap-0.5 text-[#ffd35c]"><span className="sr-only">{rank[ex.level]} / 4</span>{[1, 2, 3, 4].map((n) => <Star key={n} on={n <= rank[ex.level]} />)}</dd></div>
          <div className="flex flex-col-reverse justify-end border-l border-white/25 px-4 py-2.5"><dt className="text-sm font-semibold">{solved ? t.done : p.prize}</dt><dd key={points} className="anim-pop flex h-7 items-center gap-1.5 text-2xl leading-none font-bold tabular-nums">{solved ? <Check aria-hidden="true" className="size-7 text-[#4ade94]" strokeWidth={3} /> : <>{points} <span className="text-base">{t.points}</span></>}</dd></div>
        </dl>
      </header>

      <div className="flex items-end gap-3">
        <Ninja look={mascot} alive className="size-13 rounded-md" />
        <div className="relative min-w-0 flex-1 rounded-lg rounded-bl-none bg-muted px-3.5 py-3"><span aria-hidden="true" className="absolute bottom-0 -left-2 size-0 border-8 border-r-0 border-transparent border-b-muted" /><Rich text={ex.story[locale]} /></div>
      </div>

      <section data-tour="task" className="overflow-hidden rounded-lg border-2 border-foreground">
        <div className="flex items-center gap-2.5 bg-foreground px-3.5 py-2 text-background"><Target aria-hidden="true" className="size-5" /><h2 className="flex-1 text-base">{p.task}</h2><span className="font-bold tabular-nums" aria-label={fill(p.filled, { n: filled, total: ex.targets.length })}>{filled} / {ex.targets.length}</span></div>
        <div aria-hidden="true" className="h-1.5 bg-muted"><div className="h-full bg-on transition-[width] duration-500" style={{ width: `${(filled / ex.targets.length) * 100}%` }} /></div>
        <div className="p-3.5">
          <Rich className="text-[1.0625rem] leading-7 font-medium" text={ex.task[locale]} />
          <ul aria-label={p.cells} className="scroll-x mt-2 flex max-h-27 flex-wrap gap-1.5 overflow-y-auto pt-1">
            {ex.targets.map((c) => {
              const s = state(c);
              return (
                <li key={c}><button type="button" onClick={() => onCell(c)} title={p.states[s]} aria-label={`${c}, ${p.states[s]}`}
                  className={cn("mono relative flex h-9 min-w-12 items-center justify-center gap-1 rounded-sm border-2 px-2 text-sm font-bold transition-transform hover:-translate-y-0.5 [&_svg]:size-4",
                    { wait: "border-dashed border-points bg-task", full: "border-primary bg-surface text-primary-text", ok: "border-on bg-on text-primary-foreground", bad: "anim-shake border-danger bg-danger-soft text-danger" }[s])}>{s === "ok" ? <Check aria-hidden="true" strokeWidth={3} /> : s === "bad" ? <X aria-hidden="true" strokeWidth={3} /> : null}{c}</button></li>
              );
            })}
          </ul>
        </div>
      </section>

      {ex.needs.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-base"><Sigma aria-hidden="true" className="size-5 text-primary-text" />{p.mustUse}</h2>
          <ul className="space-y-2">
            {ex.needs.map((f) => {
              const on = used.has(f.name);
              return (
                <li key={f.name} className={cn("rounded-lg border-2 p-3 transition-colors", on ? "border-on bg-on-soft" : "border-border-strong")}>
                  <p className="flex items-center gap-2"><span className={cn("mono rounded-sm px-2 text-sm leading-7 font-bold text-white", on ? "bg-on" : "bg-info in-data-[theme=dark]:text-[#07100b]")}>{f.name}</span>{on && <span key="on" className="anim-burst flex items-center gap-1 text-sm font-bold text-on-text"><Check aria-hidden="true" className="size-4.5" strokeWidth={3} />{p.used}</span>}
                    <Link href={`/${locale}/functions/${f.name}`} target="_blank" aria-label={`${t.nav.functions}: ${f.name}`} title={t.nav.functions} className="-my-1 ml-auto flex size-9 items-center justify-center rounded-md hover:bg-muted"><ArrowUpRight aria-hidden="true" className="size-4.5" /></Link></p>
                  <p className="mt-1.5 leading-snug font-medium">{f.what[locale]}</p>
                  {f.syntax && <p className="mono mt-1.5 text-xs leading-5 break-words text-muted-foreground">={f.name}({f.syntax})</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        {hints.map((h, i) => <div key={i} className="anim-rise flex gap-3 rounded-lg border-2 border-points bg-points-soft p-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-points font-bold text-surface">{i + 1}</span><Rich className="font-medium" text={h[locale]} /></div>)}
        {hints.length < ex.hintCount && (
          <button type="button" data-tour="hint" onClick={onHint} className="group flex min-h-14 w-full items-center gap-3 rounded-lg border-2 border-dashed border-points px-3 text-left font-bold hover:bg-points-soft">
            <Lightbulb aria-hidden="true" className="size-6 shrink-0 text-points transition-transform group-hover:-rotate-12 group-hover:scale-110" />
            <span className="flex-1">{p.hint}{signedIn && !solved && <span className="block text-sm font-medium text-muted-foreground">{p.hintCost}</span>}</span>
            <span aria-hidden="true" className="flex gap-1">{Array.from({ length: ex.hintCount }, (_, i) => <span key={i} className={cn("h-5 w-2.5 rounded-xs border-2 border-points", i < hints.length && "bg-points")} />)}</span>
          </button>
        )}
        {signedIn && (
          <button type="button" onClick={onSolution} disabled={!canSolve} className="flex min-h-14 w-full items-center gap-3 rounded-lg border-2 border-border-strong px-3 text-left font-bold hover:not-disabled:border-foreground disabled:cursor-default disabled:border-dashed disabled:text-muted-foreground">
            {canSolve ? <Eye aria-hidden="true" className="size-6 shrink-0" /> : <EyeOff aria-hidden="true" className="size-6 shrink-0" />}
            <span className="flex-1">{canSolve ? p.solution : p.solutionLocked}{canSolve && !solved && <span className="block text-sm font-medium text-muted-foreground">{p.solutionWarn}</span>}</span>
            {!canSolve && <span className="flex items-center gap-1" title={`${attempts} ${p.tries}`}>{[0, 1, 2].map((i) => <span key={i} aria-hidden="true" className={cn("size-3.5 rounded-xs border-2 border-current", i < attempts && "bg-current")} />)}<Lock aria-hidden="true" className="ml-1 size-4" /></span>}
          </button>
        )}
      </section>
    </div>
  );
}
