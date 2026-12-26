import { ArrowRight } from "lucide-react";
import { Cover } from "@/components/cover";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { chooseStart } from "@/server/actions";
import { getCatalog } from "@/server/catalog";
import { requireUser } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireUser(locale, "/welcome");
  return (
    <div className="wrap py-10 sm:py-14">
      <h1 className="text-3xl leading-tight sm:text-5xl">{messages[locale].welcome.title}</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(await getCatalog()).courses.map((c, i) => (
          <form key={c.slug} action={chooseStart.bind(null, locale, c.slug)} className="anim-rise flex" style={{ animationDelay: `${i * 50}ms` }}>
            <button className="panel group flex w-full overflow-hidden text-left transition-[transform,border-color] hover:-translate-y-1 hover:border-foreground max-sm:items-center sm:flex-col">
              <Cover color={c.color} text={c.cover} className="w-full max-sm:w-32 max-sm:shrink-0 max-sm:p-2 max-sm:[&_span]:text-xs" />
              <span className="flex w-full flex-1 items-center justify-between gap-3 p-4 text-lg leading-snug font-bold">{c.title[locale]}<ArrowRight aria-hidden="true" className="size-5 shrink-0" /></span>
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
