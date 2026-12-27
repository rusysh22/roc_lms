"use client";
import { ArrowLeft, ArrowRight, GraduationCap } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Messages } from "@/i18n/messages";
import { useLocale } from "./locale";
import { mascot, Ninja } from "./ninja";
import { Button } from "./ui";
import { useViewer, useViewerId } from "./viewer";

export type TourName = keyof Messages["tour"]["steps"];
/** What each bubble points at, in the order of the texts. An empty entry talks to the whole screen. */
const targets: Record<TourName, string[]> = {
  home: ["", "next", "trail", "week", "menu", "all-menus"],
  practice: ["task", "sheet", "formula", "hint", "check"],
  cms: ["", "facts", "menu", "setup"],
  editor: ["bar", "lang", "info", "contents"],
};
const KEY = "eh_tours";
const read = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return "off"; } };
/** False when guidance is switched off for this browser. */
export const guided = () => read() !== "off";
/** The first match that is really on screen: menus exist twice, once for phones and once for computers. */
const find = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((el) => el.getClientRects().length > 0);

let replay: (() => void) | null = null;
const listeners = new Set<() => void>();
const announce = (run: (() => void) | null) => { replay = run; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Starts the tutorial of the current page again. Hidden on pages without one. */
export function TourButton({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { t } = useLocale();
  const run = useSyncExternalStore(subscribe, () => replay, () => null);
  return run && <button type="button" className={className} onClick={() => { onClick?.(); run(); }}><GraduationCap aria-hidden="true" />{t.tour.again}</button>;
}

/** Opens by itself on the first visit, once per person and browser. */
export function Tour({ name }: { name: TourName }) {
  const id = useViewerId();
  const [on, setOn] = useState(false);
  const mark = `${name}:${id ?? "guest"}`;
  useEffect(() => {
    const start = () => setOn(true);
    announce(start);
    const seen = read();
    const timer = seen !== "off" && !seen.split(" ").includes(mark) ? setTimeout(() => { if (!document.querySelector("dialog[open]")) start(); }, 900) : undefined;
    return () => { clearTimeout(timer); announce(null); };
  }, [mark]);
  const close = useCallback(() => {
    setOn(false);
    try { if (!read().split(" ").includes(mark)) localStorage.setItem(KEY, `${read()} ${mark}`.trim()); } catch { /* Private windows may refuse storage. */ }
  }, [mark]);
  return on && <Guide name={name} onClose={close} />;
}

type Hole = { x: number; y: number; w: number; h: number };
function Guide({ name, onClose }: { name: TourName; onClose: () => void }) {
  const { t } = useLocale();
  const look = useViewer() ?? mascot;
  const dialog = useRef<HTMLDialogElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  // Parts that are not on this screen are left out.
  const [steps] = useState(() => targets[name].map((target, i) => ({ target, text: t.tour.steps[name][i] })).filter((s) => !s.target || find(s.target)));
  const [at, setAt] = useState(0);
  const [hole, setHole] = useState<Hole | null>(null);
  const [place, setPlace] = useState<{ x: number; y: number; tail: "up" | "down" | "none"; tailX: number }>({ x: -9999, y: 0, tail: "none", tailX: 40 });
  const step = steps[at];

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  useLayoutEffect(() => {
    if (!step) return;
    const target = step.target ? find(step.target) : undefined;
    const settle = () => {
      const b = bubble.current?.getBoundingClientRect();
      const [vw, vh] = [innerWidth, innerHeight];
      const [bw, bh] = [bubble.current?.offsetWidth ?? 340, b ? bubble.current!.offsetHeight : 200];
      const r = target?.getBoundingClientRect();
      if (!r) {
        setHole({ x: vw / 2, y: vh / 2, w: 0, h: 0 });
        return setPlace({ x: (vw - bw) / 2, y: (vh - bh) / 2, tail: "none", tailX: 0 });
      }
      const pad = 8;
      const [x, y] = [Math.max(4, r.left - pad), Math.max(4, r.top - pad)];
      const [right, bottom] = [Math.min(vw - 4, r.right + pad), Math.min(vh - 4, r.bottom + pad)];
      setHole({ x, y, w: Math.max(0, right - x), h: Math.max(0, bottom - y) });
      const middle = (x + right) / 2;
      const left = Math.min(Math.max(16, middle - bw / 2), vw - bw - 16);
      const tailX = Math.min(Math.max(28, middle - left), bw - 28);
      if (bottom + 18 + bh < vh) setPlace({ x: left, y: bottom + 18, tail: "up", tailX });
      else if (y - 18 - bh > 0) setPlace({ x: left, y: y - 18 - bh, tail: "down", tailX });
      else if (right + 18 + bw < vw) setPlace({ x: right + 18, y: Math.min(Math.max(16, y + 16), vh - bh - 16), tail: "none", tailX });
      else if (x - 18 - bw > 0) setPlace({ x: x - 18 - bw, y: Math.min(Math.max(16, y + 16), vh - bh - 16), tail: "none", tailX });
      else setPlace({ x: vw - bw - 16, y: vh - bh - 16, tail: "none", tailX });
    };
    target?.scrollIntoView({ block: target.offsetHeight > innerHeight * 0.6 ? "start" : "center", behavior: "instant" });
    settle();
    addEventListener("scroll", settle, true);
    addEventListener("resize", settle);
    return () => { removeEventListener("scroll", settle, true); removeEventListener("resize", settle); };
  }, [step]);
  if (!step) return null;
  const last = at === steps.length - 1;
  const go = (by: number) => (at + by >= steps.length ? onClose() : setAt(Math.max(0, at + by)));
  const h = hole ?? { x: 0, y: 0, w: 0, h: 0 };
  return (
    <dialog ref={dialog} aria-label={t.tour.label} className="tour text-foreground" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <div aria-hidden="true" className="tour-blur" style={{ clipPath: `polygon(evenodd, 0px 0px, 100% 0px, 100% 100%, 0px 100%, 0px 0px, ${h.x}px ${h.y}px, ${h.x}px ${h.y + h.h}px, ${h.x + h.w}px ${h.y + h.h}px, ${h.x + h.w}px ${h.y}px, ${h.x}px ${h.y}px)` }} />
      {h.w > 0 && <div aria-hidden="true" className="tour-ring" style={{ left: h.x, top: h.y, width: h.w, height: h.h }} />}
      <div ref={bubble} className="tour-bubble flex w-[min(25rem,calc(100vw-2rem))] items-end gap-3" style={{ left: place.x, top: place.y }}>
        <Ninja look={look} alive className="size-16 rounded-lg shadow-lg max-sm:size-12" />
        <div key={at} className="anim-rise relative min-w-0 flex-1 rounded-lg rounded-bl-none border border-border-strong bg-surface p-4 shadow-2xl">
          <p aria-live="polite" className="text-[1.0625rem] leading-relaxed font-medium">{step.text}</p>
          <div aria-hidden="true" className="mt-3 flex gap-1.5">{steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-xs transition-colors ${i <= at ? "bg-primary" : "bg-muted"}`} />)}</div>
          <div className="mt-3 flex items-center gap-2">
            {!last && <Button variant="ghost" className="-ml-2 px-2 text-muted-foreground" onClick={onClose}>{t.tour.skip}</Button>}
            <span className="flex-1" />
            {at > 0 && <Button variant="outline" size="icon" aria-label={t.tour.back} onClick={() => go(-1)}><ArrowLeft aria-hidden="true" /></Button>}
            <Button autoFocus onClick={() => go(1)}>{last ? t.tour.finish : t.tour.next}{!last && <ArrowRight aria-hidden="true" />}</Button>
          </div>
        </div>
        {place.tail !== "none" && <span aria-hidden="true" className={`tour-tail ${place.tail === "up" ? "-top-2" : "-bottom-2"}`} style={{ left: Math.max(place.tailX, 92) }} />}
      </div>
    </dialog>
  );
}
