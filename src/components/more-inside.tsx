import { KeyRound } from "lucide-react";
import Link from "next/link";
import { messages } from "@/i18n/messages";
import type { Locale } from "@/content/types";
import { Button } from "./ui";

/** Says what full access adds, next to a short free part. */
export function MoreInside({ locale, title, className }: { locale: Locale; title: string; className?: string }) {
  const t = messages[locale];
  return (
    <section className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-points bg-points-soft p-5 ${className ?? ""}`}>
      <div><h2 className="text-xl">{title}</h2><p className="mt-0.5 font-medium">{t.locked.body}</p></div>
      <Button asChild size="lg"><Link href={`/${locale}/pricing`}><KeyRound aria-hidden="true" />{t.practice.lockedCta}</Link></Button>
    </section>
  );
}
