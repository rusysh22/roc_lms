"use client";
import { PartyPopper, Power, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import type { NinjaLook } from "@/content/ninja";
import { seasons, type Look } from "@/content/seasons";
import { fill } from "@/i18n/messages";
import { setFestive } from "@/server/actions";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Ninja } from "./ninja";
import { guided } from "./tour";
import { Button } from "./ui";

/** Every learner decides for themselves. The owner only sets the calendar. */
function useMood() {
  const { t } = useLocale();
  const [pending, start] = useTransition();
  const choose = (on: boolean, after?: () => void) => start(async () => {
    const ok = await setFestive(on).then(() => true, () => false);
    after?.();
    toast(ok ? (on ? "success" : "info") : "error", ok ? (on ? t.mood.kept : t.mood.off) : t.practice.failed);
  });
  return { pending, choose };
}

/** The dressed-up ninja beside the menu button. It takes no room from the menu, and its greeting opens beside the sidebar. */
export function Greeting({ look, title, ninja }: { look: Look; title: string; ninja: NinjaLook }) {
  const { t } = useLocale();
  const { pending, choose } = useMood();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" aria-label={title} aria-expanded={open} onClick={() => setOpen(true)} className="flex size-11 items-end justify-center overflow-hidden rounded-md bg-navbar-hover">
        <Ninja look={ninja} hat={look} alive bare className="size-11 rounded-none" />
      </button>
      {open && (
        <div className="absolute top-0 left-full z-50 pl-3">
          <div className="anim-pop w-60 rounded-lg border border-border-strong bg-surface p-4 text-foreground shadow-2xl">
            <p className="text-xl leading-tight font-bold text-balance break-words">{title}</p>
            <button type="button" disabled={pending} onClick={() => choose(false)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-border-strong font-semibold hover:border-foreground"><Power aria-hidden="true" className="size-4.5" />{t.mood.turnOff}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Asks once, five seconds after signing in. While a window is open it waits another five. */
export function MoodOffer({ look, ninja }: { look: Look; ninja: NinjaLook }) {
  const { locale, t } = useLocale();
  const { pending, choose } = useMood();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open || !guided()) return;
    try { if (sessionStorage.getItem("eh_mood")) return; } catch { /* Private windows may refuse storage. */ }
    const timer = setInterval(() => { if (!document.querySelector("dialog[open], :popover-open")) setOpen(true); }, 5000);
    return () => clearInterval(timer);
  }, [open]);
  const later = () => {
    try { sessionStorage.setItem("eh_mood", "later"); } catch { /* See above. */ }
    setOpen(false);
  };
  if (!open) return null;
  return (
    <aside aria-label={t.mood.title} data-season={look} className="no-print anim-burst fixed bottom-20 left-3 z-50 flex w-[min(23rem,calc(100vw-1.5rem))] gap-3 rounded-lg border-2 border-primary bg-surface p-4 text-foreground shadow-2xl lg:bottom-6 lg:left-[calc(var(--side)+1rem)]">
      <Ninja look={ninja} hat={look} alive className="size-16" />
      <div className="min-w-0 flex-1">
        <p className="pr-8 text-lg leading-tight font-bold">{fill(t.mood.ask, { name: seasons[look].name[locale] })}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.mood.hint}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button busy={pending} onClick={() => choose(true, later)}><PartyPopper aria-hidden="true" />{t.mood.keep}</Button>
          <Button variant="outline" disabled={pending} onClick={() => choose(false, later)}>{t.mood.turnOff}</Button>
        </div>
      </div>
      <button type="button" onClick={later} aria-label={t.ui.close} className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-md hover:bg-muted"><X aria-hidden="true" className="size-4.5" /></button>
    </aside>
  );
}
