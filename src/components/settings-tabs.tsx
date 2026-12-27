"use client";
import { BadgeInfo, KeyRound, UserRound, VenetianMask } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

const tabs = { ninja: VenetianMask, account: UserRound, access: KeyRound, about: BadgeInfo };
type Tab = keyof typeof tabs;
const read = (): Tab => { const h = location.hash.slice(1); return h === "license" ? "access" : h in tabs ? (h as Tab) : "ninja"; };

/** One part at a time, remembered in the address. Hidden parts stay in place, so nothing typed gets lost. */
export function SettingsTabs(panels: Record<Tab, React.ReactNode>) {
  const { t } = useLocale();
  const [at, setAt] = useState<Tab>("ninja");
  useEffect(() => {
    const sync = () => setAt(read());
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  return (
    <>
      <div role="tablist" aria-label={t.settings.title} className="mb-5 grid grid-cols-4 gap-1 rounded-lg border border-border-strong bg-surface p-1 sm:max-w-2xl">
        {(Object.keys(tabs) as Tab[]).map((k) => { const Icon = tabs[k]; return <button key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={at === k} aria-controls={`panel-${k}`} onClick={() => { setAt(k); history.replaceState(null, "", `#${k}`); }} className="flex min-h-11 items-center justify-center gap-2 rounded-md px-2 text-center leading-tight font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-selected:bg-foreground aria-selected:text-background max-sm:flex-col max-sm:gap-1 max-sm:py-2 max-sm:text-xs"><Icon aria-hidden="true" className="size-4.5" />{t.settings.tabs[k]}</button>; })}
      </div>
      {(Object.keys(tabs) as Tab[]).map((k) => <div key={k} id={`panel-${k}`} role="tabpanel" aria-labelledby={`tab-${k}`} hidden={at !== k} className={cn(at === k && "anim-rise")}>{panels[k]}</div>)}
    </>
  );
}
