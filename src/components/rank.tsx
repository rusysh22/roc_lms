"use client";
import { Check, ChevronRight, Lock } from "lucide-react";
import { useId, useRef } from "react";
import { rankAt, rankLevels, type NinjaLook } from "@/content/ninja";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import { levelFor, pointsForLevel } from "@/lib/progress";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { Bar } from "./ui";

const star = (points: number, outer: number, inner: number) => Array.from({ length: points * 2 }, (_, i) => { const r = i % 2 ? inner : outer, a = (i * Math.PI) / points; return `${i ? "L" : "M"}${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`; }).join("") + "z";
const leaf = (i: number, side: 1 | -1) => <ellipse key={`${i}${side}`} cx="50" cy="6" rx="4" ry="8.5" transform={`rotate(${side * (100 + i * 21)} 50 50) rotate(${side * 32} 50 6)`} />;
/** A throwing star that gains blades, rings, leaves, a crown, and a jewel with every rank. Colours sit under [data-rank]. */
export function RankMark({ rank, className }: { rank: number; className?: string }) {
  // A gradient inside a hidden copy paints nothing, so every mark brings its own.
  const id = useId();
  const blades = [4, 4, 5, 6, 8, 12][rank];
  const size = [40, 40, 36, 32, 32, 32][rank];
  return (
    <svg data-rank={rank} viewBox="0 0 100 100" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="rank-hi" /><stop offset=".5" className="rank-mid" /><stop offset="1" className="rank-lo" /></linearGradient></defs>
      {rank > 2 && <g className="rank-leaf">{[0, 1, 2, 3].flatMap((i) => [leaf(i, 1), leaf(i, -1)])}</g>}
      {rank > 1 && <circle cx="50" cy="50" r={rank > 2 ? 39 : 43} fill="none" stroke={`url(#${id})`} strokeWidth={rank > 3 ? 5 : 4} strokeDasharray={rank === 2 ? "10 5" : undefined} />}
      <g className={rank > 3 ? "rank-turn" : undefined}>
        <path d={star(blades, size, size * (rank > 3 ? 0.62 : 0.4))} fill={`url(#${id})`} className="rank-edge" strokeWidth="2.5" strokeLinejoin="round" />
        {rank > 0 && <path d={star(blades, size * 0.62, size * 0.3)} className="rank-dark" opacity=".28" />}
      </g>
      <circle cx="50" cy="50" r={rank > 3 ? 11 : 7} className="rank-gem rank-edge" strokeWidth="2.5" />
      {rank > 3 && <path d="M45 46l4-3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />}
      {rank > 4 && <path d="M31 13L27-6l13 9L50-9 60 3l13-9-4 19z" fill={`url(#${id})`} className="rank-edge" strokeWidth="2.5" strokeLinejoin="round" />}
    </svg>
  );
}

/** The rank as a plate that grows richer. Pointing at it, or a tap, opens the whole ladder. */
export function Rank({ points, look, className }: { points: number; look: NinjaLook; className?: string }) {
  const { locale, t } = useLocale();
  const n = t.ninja;
  const { level, remaining, ratio } = levelFor(points);
  const rank = rankAt(level);
  const plate = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const num = (v: number) => v.toLocaleString(locale === "id" ? "id-ID" : "en-GB");
  const show = () => {
    clearTimeout(timer.current);
    const [box, at] = [panel.current, plate.current?.getBoundingClientRect()];
    if (!box || !at) return;
    if (!box.matches(":popover-open")) box.showPopover();
    const { offsetWidth: w, offsetHeight: h } = box;
    // Beside the plate when there is room, otherwise below or above it, always inside the window.
    const beside = at.right + 12 + w <= innerWidth - 12;
    const left = beside ? at.right + 12 : Math.max(12, Math.min(at.left, innerWidth - w - 12));
    const top = beside ? at.top - 40 : at.bottom + 8 + h <= innerHeight - 12 ? at.bottom + 8 : at.top - h - 8;
    Object.assign(box.style, { left: `${left}px`, top: `${Math.max(12, Math.min(top, innerHeight - h - 12))}px` });
  };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => panel.current?.matches(":popover-open") && panel.current.hidePopover(), 180); };
  const mouse = (go: () => void) => (e: React.PointerEvent) => { if (e.pointerType === "mouse") go(); };
  return (
    <>
      <button ref={plate} type="button" data-rank={rank} aria-haspopup="dialog" onClick={show} onPointerEnter={mouse(show)} onPointerLeave={mouse(hide)} className={cn("rank group text-left", className)}>
        <RankMark rank={rank} className="size-10" />
        <span className="min-w-0 flex-1"><span className="block text-[1.0625rem] leading-tight font-bold">{n.ranks[rank]}</span><span className="block text-sm leading-tight font-semibold opacity-85">{t.dash.level} {level}</span></span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5" />
      </button>
      <div ref={panel} popover="auto" role="dialog" aria-label={n.ladder} onPointerEnter={mouse(show)} onPointerLeave={mouse(hide)} className="rank-panel fixed m-0 max-h-[calc(100dvh-1.5rem)] w-[min(25rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg border border-border-strong bg-surface p-4 text-foreground shadow-2xl">
        <div className="flex items-baseline justify-between gap-3"><h2 className="text-xl">{n.ladder}</h2><p className="text-sm font-bold text-points tabular-nums">{num(points)} {t.points}</p></div>
        <Bar value={ratio} label={t.dash.level} className="mt-2.5 h-3" />
        <p className="mt-1.5 text-sm font-medium text-muted-foreground">{fill(t.dash.toNext, { n: num(remaining), level: level + 1 })}</p>
        <ol className="mt-3 grid gap-1.5">
          {rankLevels.map((from, r) => {
            const last = r === rankLevels.length - 1;
            const levels = last ? [from] : Array.from({ length: rankLevels[r + 1] - from }, (_, i) => from + i);
            const mine = r === rank;
            return (
              <li key={from} aria-current={mine ? "step" : undefined} className={cn("relative flex items-center gap-3 rounded-md border-2 border-transparent px-2.5 py-2", mine && "border-primary bg-primary-soft")}>
                <RankMark rank={r} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 leading-tight font-bold">{n.ranks[r]}{r < rank && <Check aria-label={t.done} className="size-4 text-on-text" strokeWidth={3} />}{r > rank && <Lock aria-hidden="true" className="size-3.5 text-muted-foreground" />}</p>
                  <ul className="mt-1.5 flex flex-wrap items-center gap-1">
                    {levels.map((l) => { const here = l === level || (last && level > l); return <li key={l} title={`${t.dash.level} ${l}: ${num(pointsForLevel(l))} ${t.points}`} aria-current={here ? "true" : undefined} className={cn("flex h-6 min-w-6 items-center justify-center rounded-xs px-1 text-sm font-bold tabular-nums", here ? "bg-primary text-primary-foreground" : l < level ? "bg-on-soft text-on-text" : "bg-muted text-muted-foreground")}>{here && last ? level : l}{last && !here && "+"}</li>; })}
                    <li className="ml-auto text-sm font-medium text-muted-foreground tabular-nums">{num(pointsForLevel(from))} {t.points}</li>
                  </ul>
                </div>
                {mine && <span className="flex shrink-0 flex-col items-center"><Ninja look={look} alive className="size-11" /><span className="mt-0.5 text-xs font-bold">{n.here}</span></span>}
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
