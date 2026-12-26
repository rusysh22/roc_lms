"use client";
import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { locales } from "@/content/types";
import { setTheme } from "@/lib/theme";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale";

/** Two framed switches, language and theme. Borrows the text colour, so it fits dark bars and light windows. */
export function Preferences({ className }: { className?: string }) {
  const { locale, t } = useLocale();
  const path = usePathname();
  const frame = "flex rounded-md border border-current/30 p-0.5";
  const part = "relative flex h-9 min-w-10 flex-1 items-center justify-center rounded-sm px-2 text-sm font-bold before:absolute before:-inset-y-1 before:inset-x-0 [&_svg]:size-4.5";
  const on = "bg-current/15";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div role="group" aria-label={t.languages} className={cn(frame, "flex-1")}>
        {locales.map((l) => {
          const href = path.replace(/^\/(id|en)(?=\/|$)/, `/${l}`);
          // A full load switches <html lang> and keeps the query string.
          return l === locale
            ? <span key={l} aria-current="true" className={cn(part, on)}>{l.toUpperCase()}</span>
            : <a key={l} href={href} hrefLang={l} lang={l} title={t.language} aria-label={t.language} className={cn(part, "opacity-75 hover:bg-current/10 hover:opacity-100")}
                onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); location.assign(href + location.search + location.hash); }}>{l.toUpperCase()}</a>;
        })}
      </div>
      <div role="group" aria-label={t.theme} className={cn(frame, "flex-1")}>
        <button type="button" onClick={() => setTheme("light")} aria-label={t.ui.light} title={t.ui.light} className={cn(part, on, "in-data-[theme=dark]:bg-transparent in-data-[theme=dark]:opacity-75 hover:opacity-100")}><Sun aria-hidden="true" /></button>
        <button type="button" onClick={() => setTheme("dark")} aria-label={t.ui.dark} title={t.ui.dark} className={cn(part, "opacity-75 hover:opacity-100 in-data-[theme=dark]:bg-current/15 in-data-[theme=dark]:opacity-100")}><Moon aria-hidden="true" /></button>
      </div>
    </div>
  );
}
