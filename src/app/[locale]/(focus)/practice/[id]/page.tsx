import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Practice } from "@/components/practice";
import { Button, Rich } from "@/components/ui";
import { levelPoints, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { canPractice } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { practiceView } from "@/server/practice-view";
import { snapshot } from "@/server/progress";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string; id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  return { title: (await getCatalog()).exercise(id)?.title[locale as Locale] };
}
export default async function Page({ params }: Props) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const [catalog, user] = [await getCatalog(), await getUser()];
  const ex = catalog.exercise(id, user);
  if (!ex) notFound();
  // Stages are played inside their case, in order.
  const story = catalog.caseOf(id);
  if (story) redirect(`/${locale}/cases/${story}`);
  const t = messages[locale].practice;
  const all = `/${locale}/practice`;
  const back = <Link href={all} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft aria-hidden="true" className="size-4" />{t.all}</Link>;
  if (!canPractice(user, ex))
    return (
      <div className="wrap py-10">
        {back}
        <h1 className="text-3xl leading-tight">{ex.title[locale]}</h1>
        <Rich className="mt-3 max-w-xl text-muted-foreground" text={ex.story[locale]} />
        <div className="panel mt-8 max-w-xl p-6">
          <Lock aria-hidden="true" className="size-6 text-primary-text" />
          <h2 className="mt-3 text-xl">{t.lockedTitle}</h2>
          <p className="mt-1 text-muted-foreground">{t.lockedBody}</p>
          <Button asChild className="mt-5"><Link href={`/${locale}/pricing`}>{t.lockedCta}</Link></Button>
        </div>
      </div>
    );
  const { exercise, saved } = await practiceView(ex, user?.id);
  const solved = user ? (await snapshot(user.id)).solved : new Set<string>();
  const exercises = catalog.exercises;
  const at = exercises.findIndex((e) => e.id === id);
  const following = [...exercises.slice(at + 1), ...exercises.slice(0, at)].find((e) => canPractice(user, e) && !solved.has(e.id));
  const next = following ? { href: `${all}/${following.id}`, label: t.next } : { href: all, label: t.all };
  return <Practice key={ex.id} exercise={exercise} saved={saved} signedIn={Boolean(user)} points={levelPoints[ex.level]} next={next} top={back} />;
}
