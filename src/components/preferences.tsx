"use client";
import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setTheme } from "@/lib/theme";
import { cn } from "@/lib/cn";
import { Flag } from "./flag";
import { useLocale } from "./locale";

/** Every choice gets the width of the widest one, so nothing leans on its neighbour. */
const frame = "grid shrink-0 gap-0.5 rounded-md border border-current/30 p-0.5";
const lay = (stacked?: boolean) => (stacked ? "grid-flow-row" : "auto-cols-fr grid-flow-col");
const part = "relative flex h-9 min-w-10 items-center justify-center rounded-sm px-2.5 text-sm leading-none font-bold whitespace-nowrap transition-colors before:absolute before:-inset-y-1 before:inset-x-0 in-data-stacked:h-8 in-data-stacked:px-2 in-data-stacked:before:-inset-y-0.5 [&_svg]:shrink-0";
const on = "bg-current/15";
const SPOT = "eh_spot";
const bare = (path: string) => path.replace(/^\/(id|en)(?=\/|$)/, "");
const scroller = () => document.querySelector("[data-scroll]");

/** Switches the language and stays at the same spot of the same page. Gone when the owner offers one language. */
export function Languages({ className, stacked }: { className?: string; stacked?: boolean }) {
  const { locale, t, languages } = useLocale();
  const path = usePathname();
  useEffect(() => {
    try {
      const spot = JSON.parse(sessionStorage.getItem(SPOT) ?? "null");
      if (!spot) return;
      sessionStorage.removeItem(SPOT);
      if (spot.path !== bare(location.pathname)) return;
      requestAnimationFrame(() => { scrollTo(0, spot.page); scroller()?.scrollTo(0, spot.inner); });
    } catch { /* Private windows may refuse storage. */ }
  }, []);
  if (languages.length < 2) return null;
  return (
    <div role="group" data-ledge="" data-tour="language" data-stacked={stacked || undefined} aria-label={t.languages} className={cn(frame, lay(stacked), className)}>
      {languages.map((l) => {
        const href = `/${l}${bare(path)}`;
        const face = <span className="flex items-center gap-1.5"><Flag locale={l} /><span className="in-data-tight:max-[27rem]:sr-only">{l.toUpperCase()}</span></span>;
        // A full load switches <html lang> and keeps the query string. Unfinished answers survive through useDraft.
        return l === locale
          ? <span key={l} aria-current="true" className={cn(part, on)}>{face}</span>
          : <a key={l} href={href} hrefLang={l} lang={l} title={t.language} aria-label={t.language} className={cn(part, "opacity-75 hover:bg-current/10 hover:opacity-100")}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                try { sessionStorage.setItem(SPOT, JSON.stringify({ path: bare(path), page: scrollY, inner: scroller()?.scrollTop ?? 0 })); } catch { /* See above. */ }
                location.assign(href + location.search + location.hash);
              }}>{face}</a>;
      })}
    </div>
  );
}

export function Themes({ className, stacked }: { className?: string; stacked?: boolean }) {
  const { t } = useLocale();
  return (
    <div role="group" data-ledge="" data-stacked={stacked || undefined} aria-label={t.theme} className={cn(frame, lay(stacked), "[&_svg]:size-4.5", className)}>
      <button type="button" onClick={() => setTheme("light")} aria-label={t.ui.light} title={t.ui.light} className={cn(part, on, "in-data-[theme=dark]:bg-transparent in-data-[theme=dark]:opacity-75 hover:opacity-100")}><Sun aria-hidden="true" /></button>
      <button type="button" onClick={() => setTheme("dark")} aria-label={t.ui.dark} title={t.ui.dark} className={cn(part, "opacity-75 hover:opacity-100 in-data-[theme=dark]:bg-current/15 in-data-[theme=dark]:opacity-100")}><Moon aria-hidden="true" /></button>
    </div>
  );
}

/** Two framed switches, language and theme. Borrows the text colour, so it fits dark bars and light windows. */
export const Preferences = ({ className }: { className?: string }) => <div className={cn("flex items-center gap-2", className)}><Languages /><Themes className="flex-1" /></div>;
