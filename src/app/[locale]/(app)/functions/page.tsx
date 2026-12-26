import type { Metadata } from "next";
import { FunctionList } from "@/components/function-list";
import { PageHead } from "@/components/ui";
import { functionDocs } from "@/content/functions";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.functions.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].functions;
  return (
    <div className="wrap">
      <PageHead title={t.title} />
      <FunctionList items={functionDocs.map((f) => ({ name: f.name, topic: f.topic, what: f.what[locale] }))} />
    </div>
  );
}
