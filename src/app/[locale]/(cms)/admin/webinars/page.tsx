import { NewItem } from "@/components/cms/fields";
import { TalkRows } from "@/components/cms/talk-form";
import { PageHead } from "@/components/ui";
import type { Locale, Talk } from "@/content/types";
import { cms } from "@/i18n/cms";
import { phaseOf } from "@/lib/talks";
import { createTalk } from "@/server/cms-actions";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const rows = await db().talk.findMany({ where: { status: { not: "DELETED" } }, orderBy: { createdAt: "desc" } });
  const now = new Date();
  // Upcoming sessions first, the nearest on top. The rest follows with the newest first.
  const items = rows.map((r) => { const t = r.data as unknown as Talk; return { ...t, status: r.status as "DRAFT" | "PUBLISHED", phase: phaseOf(t, now), at: t.start ? Date.parse(t.start) : r.createdAt.getTime() }; })
    .sort((a, b) => Number(b.at > now.getTime()) - Number(a.at > now.getTime()) || (a.at > now.getTime() ? a.at - b.at : b.at - a.at));
  return <div className="wrap pb-10"><PageHead title={c.nav.webinars} lead={c.talks.hint}><NewItem label={c.talks.new} eg="talk" action={createTalk.bind(null, locale)} /></PageHead><TalkRows items={items} /></div>;
}
