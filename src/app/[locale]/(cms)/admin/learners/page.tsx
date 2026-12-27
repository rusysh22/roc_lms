import { ChartPie, UserPlus } from "lucide-react";
import Link from "next/link";
import { Learners } from "@/components/cms/learners";
import { Button, formatDay, PageHead } from "@/components/ui";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { hasAccess } from "@/lib/billing";
import { formatShort } from "@/lib/day";
import { readFilters } from "@/lib/learner-filters";
import { jakartaDay, levelFor } from "@/lib/progress";
import { listLearners } from "@/server/learners";
import { requireAdmin } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const { learners: c, nav, insight } = cms[locale];
  const asked = readFilters(await searchParams);
  const { rows, counts, total, page, pages } = await listLearners(asked);
  const today = Date.parse(jakartaDay());
  const relative = new Intl.RelativeTimeFormat(locale === "id" ? "id-ID" : "en-GB", { numeric: "auto" });
  const since = (day: string | null) => {
    if (!day) return c.never;
    const days = Math.round((Date.parse(day) - today) / 86400_000);
    if (days < -30) return formatDay(new Date(day), locale);
    const text = relative.format(days, "day");
    return text[0].toUpperCase() + text.slice(1);
  };
  return (
    <div className="wrap">
      <PageHead title={nav.learners}><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href={`/${locale}/admin/learners/market`}><ChartPie aria-hidden="true" />{insight.market}</Link></Button><Button asChild><Link href={`/${locale}/admin/learners/new`}><UserPlus aria-hidden="true" />{c.add}</Link></Button></div></PageHead>
      <Learners counts={counts} total={total} pages={pages} filters={{ ...asked, page }} rows={rows.map((u) => ({
        id: u.id, name: u.name, email: u.email, owner: u.role === "ADMIN", paid: hasAccess(u), until: hasAccess(u) && u.premiumUntil ? formatShort(u.premiumUntil, locale) : undefined, waiting: u.waiting, look: ninjaOf(u),
        points: u.points, level: levelFor(u.points).level, last: since(u.last), joined: formatDay(u.createdAt, locale),
      }))} />
    </div>
  );
}
