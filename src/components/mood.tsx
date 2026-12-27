"use client";
import { PartyPopper, Power, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import type { NinjaLook } from "@/content/ninja";
import { seasons, type Look } from "@/content/seasons";
import { fill } from "@/i18n/messages";
import { cn } from "@/lib/cn";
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

/** Holiday greeting at the foot of the menu. Pointing at it offers to put the decoration away. */
export function Greeting({ look, title, ninja, className }: { look: Look; title: string; ninja: NinjaLook; className?: string }) {
  const { t } = useLocale();
  const { pending, choose } = useMood();
  return (
    <div data-ledge="" className={cn("group relative mx-3 mb-3 flex-col rounded-md bg-navbar-hover p-2.5", className)}>
      <div className="flex items-center gap-3">
        <Ninja look={ninja} hat={look} alive bare className="size-13 rounded-none" />
        <p className="min-w-0 text-[1.0625rem] leading-tight font-bold text-balance break-words">{title}</p>
      </div>
      <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 group-focus-within:grid-rows-[1fr] group-hover:grid-rows-[1fr] pointer-coarse:grid-rows-[1fr]">
        <div className="overflow-hidden">
          <button type="button" disabled={pending} onClick={() => choose(false)} className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-navbar-muted font-semibold hover:bg-navbar"><Power aria-hidden="true" className="size-4.5" />{t.mood.turnOff}</button>
        </div>
      </div>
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
