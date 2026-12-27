"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { mascot, Ninja } from "./ninja";
import { Rich } from "./ui";
import { useViewer } from "./viewer";

export type Tip = { n: number; cell: string; keys?: string; title: string; text: string; bad?: boolean };
/** Key names as key caps: "Ctrl + D". */
export const Keys = ({ keys }: { keys: string }) => <span className="inline-flex flex-wrap gap-1">{keys.split(" + ").map((k) => <kbd key={k} className="mono rounded-sm border border-b-3 border-border-strong bg-surface-2 px-1.5 text-xs leading-5 font-bold text-foreground">{k}</kbd>)}</span>;

/** The ninja points at a cell and explains what just happened. Never takes focus or clicks. */
export function Tell({ tip, grid, onClose }: { tip: Tip; grid: React.RefObject<HTMLElement | null>; onClose: () => void }) {
  const look = useViewer() ?? mascot;
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ x: -9999, y: 0, side: "left" as "left" | "top" | "bottom", tail: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.matches(":popover-open")) el.showPopover();
    const place = () => {
      const cell = grid.current?.querySelector<HTMLElement>(`[data-cell="${tip.cell}"]`);
      const r = (cell?.querySelector("input") ?? cell)?.getBoundingClientRect();
      if (!r) return;
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      // Beside the cell first: the cells below usually wait for answers too.
      if (r.right + 14 + w < innerWidth - 8) {
        const y = Math.min(Math.max(8, r.top + r.height / 2 - 30), innerHeight - h - 8);
        return setAt({ x: r.right + 14, y, side: "left", tail: Math.min(Math.max(12, r.top + r.height / 2 - y), h - 12) });
      }
      const x = Math.min(Math.max(8, r.left + 20 - w / 3), innerWidth - w - 8);
      const below = r.bottom + 14 + h < innerHeight;
      setAt({ x, y: below ? r.bottom + 12 : Math.max(8, r.top - h - 12), side: below ? "top" : "bottom", tail: Math.min(Math.max(16, r.left + 20 - x), w - 16) });
    };
    place();
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    return () => { removeEventListener("scroll", place, true); removeEventListener("resize", place); };
  }, [tip, grid]);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const timer = setTimeout(() => close.current(), 4000 + tip.text.length * 45);
    return () => clearTimeout(timer);
  }, [tip]);
  return (
    <div ref={ref} popover="manual" data-tell="" className="pointer-events-none fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0" style={{ left: at.x, top: at.y }}>
      <div key={tip.n} role={tip.bad ? "alert" : "status"} className={cn("anim-burst relative flex w-[min(21rem,calc(100vw-1rem))] gap-3 rounded-lg border-2 bg-surface p-3 text-foreground shadow-2xl", tip.bad ? "anim-deny border-danger" : "border-primary")}>
        <span aria-hidden="true" className={cn("absolute size-3.5 rotate-45 border-2 bg-surface", tip.bad ? "border-danger" : "border-primary", { left: "-left-2 border-t-0 border-r-0", top: "-top-2 border-r-0 border-b-0", bottom: "-bottom-2 border-t-0 border-l-0" }[at.side])}
          style={at.side === "left" ? { top: at.tail - 7 } : { left: at.tail - 7 }} />
        <Ninja look={look} className="size-11 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1">
          <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 font-bold", tip.bad && "text-danger")}>{tip.title}{tip.keys && <Keys keys={tip.keys} />}</p>
          <Rich className="mt-0.5 text-sm leading-snug" text={tip.text} />
        </div>
      </div>
    </div>
  );
}
