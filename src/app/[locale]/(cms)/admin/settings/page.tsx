import { SiteForm } from "@/components/cms/site-form";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { getCatalog } from "@/server/catalog";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  return <div className="wrap max-w-4xl"><PageHead title={cms[locale].nav.settings} /><SiteForm site={(await getCatalog()).site} /></div>;
}
