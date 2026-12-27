import type { Metadata } from "next";
import { ShortcutList } from "@/components/shortcut-list";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = messages[(await params).locale as Locale]?.keys;
  return { title: k?.title, description: k?.lead };
}
export default async function Page({ params }: Props) {
  const k = messages[(await params).locale as Locale].keys;
  return <div className="wrap"><PageHead title={k.title} lead={k.lead} /><ShortcutList /></div>;
}
