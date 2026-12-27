import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Languages } from "./preferences";

/** Way back on the left, language on the right. On phones the language sits in the top bar instead. */
export function Crumb({ href, label }: { href: string; label: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <Link href={href} className="inline-flex min-h-11 min-w-0 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" className="size-4 shrink-0" />{label}</Link>
      <Languages className="w-23 shrink-0 max-lg:hidden" />
    </div>
  );
}
