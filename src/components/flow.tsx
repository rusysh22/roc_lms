"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";
type Spot = { x: number; y: number };
type Drag = { el: HTMLElement; items: HTMLElement[]; tops: number[]; heights: number[]; gap: number; from: number; to: number; startY: number; y: number; frame: number; stop: () => void };

/** Moves one entry to another place. Never mutates. */
export function shift<T>(list: readonly T[], from: number, to: number) {
  const out = [...list];
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
}

/**
 * A list whose entries glide to their new place, slide in when added, and light up when moved.
 * With `onMove`, entries can also be dragged by the element marked `data-grip`. The arrow buttons stay for keyboards.
 */
export function Flow({ as: Tag = "div", onMove, className, children, ...props }: { as?: "ul" | "ol" | "div" | "tbody"; onMove?: (from: number, to: number) => void } & Omit<React.HTMLAttributes<HTMLElement>, "onPointerDown">) {
  const ref = useRef<HTMLElement>(null);
  const spots = useRef<Map<HTMLElement, Spot> | null>(null);
  const order = useRef<HTMLElement[]>([]);
  const dropped = useRef<HTMLElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const move = useRef(onMove);
  useEffect(() => { move.current = onMove; });

  useLayoutEffect(() => {
    const host = ref.current;
    if (!host || drag.current) return;
    const items = [...host.children] as HTMLElement[];
    const now = new Map(items.map((el) => [el, { x: el.offsetLeft, y: el.offsetTop }]));
    const before = spots.current;
    const kept = order.current.filter((el) => now.has(el));
    const reordered = kept.some((el, i) => items.filter((x) => before?.has(x))[i] !== el);
    if (before && items.length <= 120 && !still()) {
      const fresh = items.filter((el) => !before.has(el));
      for (const el of items) {
        const old = before.get(el);
        const at = now.get(el)!;
        if (!old) {
          el.animate([{ opacity: 0, transform: "translateY(-14px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: ease });
          // One new entry was added on purpose, a whole batch comes from a filter.
          if (fresh.length === 1 && before.size) light(el);
        } else if (Math.abs(old.x - at.x) + Math.abs(old.y - at.y) > 2) {
          el.animate([{ transform: `translate(${old.x - at.x}px, ${old.y - at.y}px)` }, { transform: "none" }], { duration: 340, easing: ease });
        }
      }
      if (reordered) {
        const moved = dropped.current ?? items.find((el) => el.contains(document.activeElement));
        if (moved) light(moved);
      }
    }
    dropped.current = null;
    spots.current = now;
    order.current = items;
  });
  useEffect(() => () => drag.current?.stop(), []);

  function grab(e: React.PointerEvent) {
    const host = ref.current;
    const grip = (e.target as HTMLElement).closest<HTMLElement>("[data-grip]");
    if (!host || !move.current || !grip || e.button !== 0 || grip.closest("[data-flow]") !== host) return;
    const items = [...host.children] as HTMLElement[];
    const from = items.findIndex((el) => el.contains(grip));
    if (from < 0 || items.length < 2) return;
    e.preventDefault();
    const boxes = items.map((el) => el.getBoundingClientRect());
    const el = items[from];
    // Inside a scrolling frame the frame moves, otherwise the page does.
    const frameBox = host.closest<HTMLElement>("[data-scroll-box]");
    const shifted = () => scrollY + (frameBox?.scrollTop ?? 0);
    const area = frameBox?.getBoundingClientRect();
    const [upper, lower] = area ? [area.top + 40, area.bottom - 40] : [110, innerHeight - 110];
    const slide = (by: number) => (frameBox ?? window).scrollBy(0, by);
    const d: Drag = {
      el, items, from, to: from, tops: boxes.map((b) => b.top + shifted()), heights: boxes.map((b) => b.height), gap: Math.max(0, boxes[1].top - boxes[0].bottom),
      startY: e.clientY + shifted(), y: e.clientY, frame: 0, stop: () => {},
    };
    drag.current = d;
    items.forEach((x) => { if (x !== el) x.style.transition = `transform 200ms ${ease}`; });
    Object.assign(el.style, { zIndex: "30", background: "var(--surface)", boxShadow: "0 0 0 2px var(--accent), 0 18px 40px -12px rgb(0 0 0 / 0.45)", borderRadius: "8px" });
    document.body.style.cssText += "user-select:none;cursor:grabbing;";
    const offset = (i: number) => (i > d.from && i <= d.to ? -1 : i < d.from && i >= d.to ? 1 : 0) * (d.heights[d.from] + d.gap);
    const frame = () => {
      // Near the edge of the screen the page scrolls along.
      if (d.y < upper) slide(-9);
      else if (d.y > lower) slide(9);
      const by = d.y + shifted() - d.startY;
      const [top, bottom] = [d.tops[from] + by, d.tops[from] + d.heights[from] + by];
      d.to = from;
      items.forEach((_, i) => {
        const middle = d.tops[i] + d.heights[i] / 2;
        if (i > from && bottom > middle) d.to = Math.max(d.to, i);
        if (i < from && top < middle) d.to = Math.min(d.to, i);
      });
      el.style.transform = `translateY(${by}px)`;
      items.forEach((x, i) => { if (i !== from) x.style.transform = `translateY(${offset(i)}px)`; });
      d.frame = requestAnimationFrame(frame);
    };
    const onMovePointer = (ev: PointerEvent) => { d.y = ev.clientY; };
    const finish = (keep: boolean) => {
      cancelAnimationFrame(d.frame);
      const by = d.y + shifted() - d.startY;
      const seen = new Map(items.map((x, i) => [x, { x: x.offsetLeft, y: x.offsetTop + (i === from ? by : keep ? offset(i) : 0) }]));
      d.stop();
      if (keep && d.to !== from) {
        spots.current = seen;
        dropped.current = el;
        move.current?.(from, d.to);
      } else if (!still()) el.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 220, easing: ease });
    };
    const up = () => finish(true);
    const cancel = () => finish(false);
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") cancel(); };
    d.stop = () => {
      cancelAnimationFrame(d.frame);
      drag.current = null;
      items.forEach((x) => Object.assign(x.style, { transform: "", transition: "", zIndex: "", background: "", boxShadow: "", borderRadius: "" }));
      Object.assign(document.body.style, { userSelect: "", cursor: "" });
      removeEventListener("pointermove", onMovePointer);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key);
    };
    addEventListener("pointermove", onMovePointer);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key);
    d.frame = requestAnimationFrame(frame);
  }
  const Host = Tag as "div";
  return <Host ref={ref as React.Ref<HTMLDivElement>} data-flow="" onPointerDown={grab} className={cn("relative *:relative", className)} {...props}>{children}</Host>;
}
/** A short glow that says: this one just changed. */
function light(el: HTMLElement) {
  el.animate([{ boxShadow: "0 0 0 3px var(--accent)", zIndex: 5 }, { boxShadow: "0 0 0 3px var(--accent)", zIndex: 5, offset: 0.5 }, { boxShadow: "0 0 0 3px transparent", zIndex: 5 }], { duration: 1100, easing: "ease-out" });
}
