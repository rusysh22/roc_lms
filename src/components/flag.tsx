import type { Locale } from "@/content/types";
import { cn } from "@/lib/cn";

/** Shapes from flag-icons by Panayiotis Lipiridis, MIT. License text: docs/licenses/flag-icons.txt */
const flags: Record<Locale, React.ReactNode> = {
  id: <><path fill="#e70011" d="M0 0h640v480H0z" /><path fill="#fff" d="M0 240h640v240H0Z" /></>,
  en: <><path fill="#012169" d="M0 0h640v480H0z" /><path fill="#fff" d="M0 0h80l560 420v60h-80L0 60Zm560 0h80v60L80 480H0v-60Z" /><path fill="#c8102e" d="M373.3 240 640 440v40L320 240ZM320 280 53.3 480H0l320-240ZM0 0l320 240h-53.3L0 40Zm586.7 0H640L320 240v-40Z" /><path fill="#fff" d="M240 0v480h160V0zM0 160v160h640V160z" /><path fill="#c8102e" d="M272 0v480h96V0zM0 192v96h640v-96z" /></>,
};
export const Flag = ({ locale, className }: { locale: Locale; className?: string }) => (
  <svg viewBox="0 0 640 480" aria-hidden="true" className={cn("h-3.5 w-auto shrink-0 rounded-[2px] outline-1 -outline-offset-1 outline-black/20", className)}>{flags[locale]}</svg>
);
