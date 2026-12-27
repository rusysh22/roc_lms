import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MoreInside } from "@/components/more-inside";
import { Sheet } from "@/components/sheet";
import { functionByName, syntax } from "@/content/functions";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { openFunctions } from "@/server/access";
import { getUser } from "@/server/user";
import { getCatalog } from "@/server/catalog";

type Props = { params: Promise<{ locale: string; name: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, name } = await params;
  const f = functionByName.get(name.toUpperCase());
  return f ? { title: f.name, description: f.what[locale as Locale] } : {};
}
export default async function Page({ params }: Props) {
  const { locale: l, name } = await params;
  const locale = l as Locale;
  const f = functionByName.get(name.toUpperCase());
  if (!f) notFound();
  const t = messages[locale];
  const { exercises } = await getCatalog();
  const related = exercises.filter((e) => e.requires.includes(f.name));
  const open = openFunctions(await getUser(), exercises).has(f.name);
  return (
    <div className="wrap max-w-4xl pt-6 sm:pt-10">
      <Link href={`/${locale}/functions`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" className="size-4" />{t.functions.title}</Link>
      <h1 className="mono mt-3 text-3xl sm:text-4xl">{f.name}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{f.what[locale]}</p>
      {!open ? <MoreInside locale={locale} className="mt-8" title={fill(t.functions.lockedTitle, { name: f.name })} /> : <>
      <h2 className="mt-8 text-xl">{t.functions.syntax}</h2>
      <p className="mono mt-2 overflow-x-auto rounded-md border bg-surface px-4 py-3 text-sm"><b>{f.name}</b>({syntax[f.name]})</p>
      <h2 className="mt-8 text-xl">{t.functions.example}</h2>
      <Sheet className="mt-3" cells={f.cells} select={f.result} formats={f.name === "DATE" ? { [f.result]: "date" } : /YEAR|MONTH|DAY/.test(f.name) ? { A1: "date" } : undefined} minCols={6} minRows={7} />
      <h2 className="mt-8 text-xl">{t.functions.exercises}</h2>
      {related.length ? (
        <ul className="panel mt-3 divide-y overflow-hidden">
          {related.map((e) => <li key={e.id}><Link href={`/${locale}/practice/${e.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 font-medium hover:bg-surface-2">{e.title[locale]}<ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" /></Link></li>)}
        </ul>
      ) : <p className="mt-2 text-muted-foreground">{t.functions.noExercise}</p>}
      </>}
    </div>
  );
}
