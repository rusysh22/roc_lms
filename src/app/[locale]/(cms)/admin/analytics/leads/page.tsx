import { ChartPie } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsHead } from "@/components/cms/analytics";
import { Leads } from "@/components/cms/leads";
import { Button } from "@/components/ui";
import { aboutOf, answerName } from "@/content/about";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { formatShort } from "@/lib/day";
import { readLeadFilters, signalKeys } from "@/lib/leads";
import { readOrigin } from "@/lib/traffic";
import { listLeads } from "@/server/traffic";
import { requireAdmin } from "@/server/user";

export const metadata: Metadata = { title: "CMS" };
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const asked = readLeadFilters(await searchParams);
  const { rows, page, ...rest } = await listLeads(asked);
  return (
    <div className="wrap pb-10">
      <AnalyticsHead locale={locale} tab="leads"><Button asChild variant="outline"><Link href={`/${locale}/admin/learners/market`}><ChartPie aria-hidden="true" />{cms[locale].analytics.leads.market}</Link></Button></AnalyticsHead>
      <Leads {...rest} filters={{ ...asked, page }} rows={rows.map((r) => {
        const about = aboutOf(r.about), origin = readOrigin(r.origin);
        return { id: r.id, name: r.name, email: r.email, score: r.score, signs: signalKeys.filter((k) => r[k]), stage: r.stage, source: origin?.source ?? "", campaign: origin?.campaign ?? "", goal: about.goal ? answerName("goal", about.goal)?.[locale] ?? "" : "", last: r.last ? formatShort(new Date(`${r.last}T00:00:00+07:00`), locale) : "", joined: formatShort(r.createdAt, locale),
          // The number only travels when this person allowed it.
          phone: r.contact ? about.phone ?? "" : "" };
      })} />
    </div>
  );
}
