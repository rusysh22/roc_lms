import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { getCatalog } from "@/server/catalog";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.nav.privacy };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  return <Legal title={messages[locale].nav.privacy} text={(await getCatalog()).site.privacy[locale]} />;
}
