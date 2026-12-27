import type { Metadata } from "next";
import { ShortcutList } from "@/components/shortcut-list";
import { MoreInside } from "@/components/more-inside";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { fill, messages } from "@/i18n/messages";
import { isFull, shortcutRows } from "@/server/access";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = messages[(await params).locale as Locale]?.keys;
  return { title: k?.title, description: k?.lead };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const k = messages[locale].keys;
  const user = await getUser();
  const all = shortcutRows(user);
  const locked = Object.values(all).flat().filter((x) => x.keys === null).length;
  return (
    <div className="wrap">
      <PageHead title={k.title} lead={k.lead} />
      {!isFull(user) && <MoreInside locale={locale} className="mb-5" title={fill(k.more, { n: locked })} />}
      <ShortcutList all={all} />
    </div>
  );
}
