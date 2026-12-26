import type { Metadata } from "next";
import { PracticeList } from "@/components/practice-list";
import { PageHead } from "@/components/ui";
import { levelPoints, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { canPractice } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.practice.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].practice;
  const user = await getUser();
  const solved = user ? (await snapshot(user.id)).solved : new Set<string>();
  return (
    <div className="wrap">
      <PageHead title={t.title} />
      <PracticeList items={(await getCatalog()).exercises.map((e) => ({
        id: e.id, fn: e.fn, topic: e.topic, level: e.level, title: e.title[locale], names: e.requires, points: levelPoints[e.level],
        solved: solved.has(e.id), locked: !canPractice(user, e),
      }))} />
    </div>
  );
}
