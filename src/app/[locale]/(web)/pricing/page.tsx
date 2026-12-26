import type { Metadata } from "next";
import { PlanTable } from "@/components/plan-table";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.pricing.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].pricing;
  const user = await getUser();
  return <div className="wrap max-w-3xl"><PageHead title={t.title} lead={t.lead} /><PlanTable locale={locale} owned={Boolean(user?.premiumAt)} /></div>;
}
