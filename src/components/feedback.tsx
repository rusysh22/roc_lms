"use client";
import { CircleAlert, CircleCheckBig, Info, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";
import { Button } from "./ui";

/** The one place for messages, questions, and pop-ups. Never use alert() or confirm(). */
type Kind = "success" | "error" | "warning" | "info";
type Toast = { id: number; kind: Kind; text: string };
type Ask = { title: string; body?: string; yes?: string; danger?: boolean; done: (ok: boolean) => void };

function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: T) => { value = next; listeners.forEach((f) => f()); },
    on: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
  };
}
const none: Toast[] = [];
const toasts = store<Toast[]>(none);
const question = store<Ask | null>(null);
let counter = 0;

export function toast(kind: Kind, text: string) {
  // The same message twice only restarts its time.
  toasts.set([...toasts.get().filter((t) => t.text !== text).slice(-3), { id: ++counter, kind, text }]);
}
/** Resolves to true when the person agrees. */
export const ask = (q: Omit<Ask, "done">) => new Promise<boolean>((done) => { question.get()?.done(false); question.set({ ...q, done }); });

const looks: Record<Kind, [typeof Info, string, number]> = {
  success: [CircleCheckBig, "bg-on-soft text-on-text border-on", 4000],
  info: [Info, "bg-info-soft text-info border-info", 5000],
  warning: [TriangleAlert, "bg-points-soft text-points border-points", 6000],
  error: [CircleAlert, "bg-danger-soft text-danger border-danger", 7000],
};
function ToastCard({ toast: x }: { toast: Toast }) {
  const { t } = useLocale();
  const [Icon, tone, time] = looks[x.kind];
  const [leaving, setLeaving] = useState(false);
  const close = () => {
    setLeaving(true);
    setTimeout(() => toasts.set(toasts.get().filter((y) => y.id !== x.id)), 200);
  };
  const [soft, text, border] = tone.split(" ");
  const [held, setHeld] = useState(false);
  const left = useRef(time);
  useEffect(() => {
    if (held) return;
    const from = performance.now();
    const timer = setTimeout(close, left.current);
    return () => { clearTimeout(timer); left.current -= performance.now() - from; };
  }, [held]);
  return (
    <li role={x.kind === "error" ? "alert" : "status"} data-toast={x.kind} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}
      className={cn("anim-toast pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-lg border-2 bg-surface p-3 text-foreground shadow-xl", border, leaving && "toast-leave")}>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", soft, text)}><Icon aria-hidden="true" className="anim-throw size-5.5" /></span>
      <p className="min-w-0 flex-1 font-semibold break-words">{x.text}</p>
      <button type="button" onClick={close} aria-label={t.ui.close} className="flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-muted"><X aria-hidden="true" className="size-4.5" /></button>
      <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-0 h-1 origin-left bg-current", text)} style={{ animation: `drain ${time}ms linear forwards`, animationPlayState: held ? "paused" : "running" }} />
    </li>
  );
}

/** Glass window in the middle of the screen. Escape, the backdrop, and the cross close it. */
export function Modal({ label, onClose, children, className, behind, plain }: { label: string; onClose: () => void; children: React.ReactNode; className?: string; behind?: React.ReactNode; plain?: boolean }) {
  const { t } = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("[data-focus]")?.focus();
    }
    return () => el?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} className="glass-dialog text-foreground" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      {behind}
      <div className="relative flex size-full items-center justify-center overflow-y-auto p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className={cn("glass anim-burst relative m-auto w-full max-w-md rounded-lg p-6 shadow-2xl sm:p-7", className)}>
          {!plain && <button type="button" onClick={onClose} aria-label={t.ui.close} className="absolute top-3 right-3 z-10 flex size-10 items-center justify-center rounded-md bg-surface text-foreground hover:bg-muted"><X aria-hidden="true" className="size-5" /></button>}
          {children}
        </div>
      </div>
    </dialog>
  );
}

/** Mounted once in the root layout. */
export function Feedback() {
  const { t } = useLocale();
  const list = useSyncExternalStore(toasts.on, toasts.get, () => none);
  const q = useSyncExternalStore(question.on, question.get, () => null);
  const host = useRef<HTMLUListElement>(null);
  // Showing the popover again lifts messages above any open window.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (!list.length) return;
    // One place everywhere: the bottom middle of the page, above whatever is docked there. Titles, Save, and Create sit at the top.
    const docks = [...document.querySelectorAll("[data-dock]")].map((b) => b.getBoundingClientRect()).filter((r) => r.height && r.top < innerHeight && r.bottom > innerHeight - 90).map((r) => r.top);
    const room = document.getElementById("content")?.getBoundingClientRect();
    el.style.bottom = `${innerHeight - Math.max(innerHeight * 0.35, Math.min(innerHeight, ...docks)) + 12}px`;
    el.style.left = `${room ? room.left + room.width / 2 : innerWidth / 2}px`;
    el.showPopover();
  }, [list]);
  const answer = (ok: boolean) => { q?.done(ok); question.set(null); };
  return (
    <>
      {q && (
        <Modal key={q.title} label={q.title} onClose={() => answer(false)} plain className="max-w-sm">
          <span className={cn("flex size-12 items-center justify-center rounded-md", q.danger ? "bg-danger-soft text-danger" : "bg-points-soft text-points")}><TriangleAlert aria-hidden="true" className="size-6" /></span>
          <h2 className="mt-4 text-xl leading-snug">{q.title}</h2>
          {q.body && <p className="mt-1.5 text-muted-foreground">{q.body}</p>}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="outline" autoFocus onClick={() => answer(false)}>{t.ui.cancel}</Button>
            <Button variant={q.danger ? "destroy" : "primary"} onClick={() => answer(true)}>{q.yes ?? t.ui.yes}</Button>
          </div>
        </Modal>
      )}
      <ul ref={host} popover="manual" aria-label={t.ui.notices} className="pointer-events-none fixed inset-auto m-0 w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 space-y-2.5 overflow-visible border-0 bg-transparent p-0">
        {list.map((x) => <ToastCard key={x.id} toast={x} />)}
      </ul>
    </>
  );
}

/** Brings the next step into view and makes it pulse once `on` becomes true. */
export function useNudge<T extends HTMLElement>(on: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!on) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => ref.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }), 120);
    return () => clearTimeout(timer);
  }, [on]);
  return ref;
}
