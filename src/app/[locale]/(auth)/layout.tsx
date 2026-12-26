import Link from "next/link";
import { mascot, Ninja } from "@/components/ninja";
import { Preferences } from "@/components/preferences";
import { MiniShowcase, Showcase } from "@/components/showcase";
import { Logo } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].auth;
  return (
    <div className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-[1.15fr_1fr]">
      <header data-color="forest" className="cover flex flex-col justify-between gap-8 px-4 pt-3 pb-14 sm:px-8 lg:p-10 xl:px-14">
        <div className="flex items-center justify-between"><Link href={`/${locale}`} aria-label="ExcelHack Academy"><Logo /></Link><Preferences /></div>
        <div className="mx-auto w-full max-w-xl">
          <div className="flex items-end gap-4 sm:gap-6">
            <Ninja look={mascot} alive className="size-24 rounded-lg border-2 border-accent sm:size-32" />
            <div><p className="text-3xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl">{t.hero}</p><p className="mt-2 text-lg font-medium max-sm:hidden">{t.heroLead}</p></div>
          </div>
          <div className="mt-5 lg:hidden"><MiniShowcase /></div>
          <div className="mt-8 max-lg:hidden"><Showcase bare className="[&_[role=grid]]:text-foreground [&_input]:text-foreground" /></div>
        </div>
        <span className="max-lg:hidden" />
      </header>
      <main className="flex items-start justify-center px-4 pb-10 sm:px-8 lg:items-center lg:py-10">
        <div className="panel relative w-full max-w-md p-6 shadow-xl max-lg:-mt-9 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
