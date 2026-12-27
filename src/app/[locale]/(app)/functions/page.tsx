import type { Metadata } from "next";
import { FunctionList } from "@/components/function-list";
import { MoreInside } from "@/components/more-inside";
import { PageHead } from "@/components/ui";
import { functionDocs } from "@/content/functions";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { openFunctions } from "@/server/access";
import { getCatalog } from "@/server/catalog";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.functions.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const t = messages[locale].functions;
  const open = openFunctions(await getUser(), (await getCatalog()).exercises);
  const items = functionDocs.map((f) => ({ name: f.name, topic: f.topic, what: f.what[locale], locked: !open.has(f.name) }));
  const locked = items.filter((i) => i.locked).length;
  return (
    <div className="wrap">
      <PageHead title={t.title} />
      {locked > 0 && <MoreInside locale={locale} className="mb-5" title={fill(t.more, { n: locked })} />}
      <FunctionList items={items} />
    </div>
  );
}
