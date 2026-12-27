import { DataDesk } from "@/components/cms/data-desk";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const c = cms[(await params).locale as Locale];
  await requireAdmin();
  const live = { where: { status: { not: "DELETED" as const } } };
  const [exercises, courses, learners, orders] = await Promise.all([db().exercise.count(live), db().course.count(live), db().user.count({ where: { role: "LEARNER" } }), db().order.count()]);
  return <div className="wrap"><PageHead title={c.data.title} lead={c.data.lead} /><DataDesk counts={{ exercises, courses, learners, orders }} /></div>;
}
