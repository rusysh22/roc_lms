import { Search, ShieldCheck } from "lucide-react";
import { AccessSwitch } from "@/components/cms/lists";
import { Ninja } from "@/components/ninja";
import { NinjaCardButton } from "@/components/ninja-card";
import { Badge, Button, formatDay, PageHead } from "@/components/ui";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { fill, messages } from "@/i18n/messages";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string | string[] }> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const { learners: c, nav } = cms[locale];
  const t = messages[locale];
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] } : {};
  const [users, total] = await Promise.all([db().user.findMany({ where, orderBy: { createdAt: "desc" }, take: 50 }), db().user.count({ where })]);
  const sums = await db().pointEntry.groupBy({ by: ["userId"], where: { userId: { in: users.map((u) => u.id) } }, _sum: { points: true } });
  const points = new Map(sums.map((s) => [s.userId, s._sum.points ?? 0]));
  return (
    <div className="wrap">
      <PageHead title={nav.learners}>
        <form className="flex w-full gap-2 sm:w-auto"><input type="search" name="q" defaultValue={q} maxLength={100} placeholder={c.search} aria-label={c.search} className="field min-w-0 flex-1 sm:w-72" /><Button aria-label={c.search}><Search aria-hidden="true" /></Button></form>
      </PageHead>
      <p className="mb-3 font-medium">{users.length ? fill(c.showing, { n: users.length, total }) : c.none}</p>
      {users.length > 0 && (
        <ul className="panel divide-y">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
              <NinjaCardButton id={u.id} label={`${t.ninja.card}: ${u.name}`} className="shrink-0"><Ninja look={ninjaOf(u)} className="size-12" /></NinjaCardButton>
              <div className="min-w-44 flex-1"><p className="flex flex-wrap items-center gap-2 text-lg font-bold">{u.name}{u.role === "ADMIN" && <Badge tone="info" icon={ShieldCheck}>{t.ninja.owner}</Badge>}</p><p className="break-all text-muted-foreground">{u.email}</p></div>
              <dl className="flex gap-6 text-sm [&_dd]:font-bold [&_dt]:text-muted-foreground"><div><dt>{c.points}</dt><dd className="tabular-nums">{points.get(u.id) ?? 0}</dd></div><div><dt>{c.joined}</dt><dd>{formatDay(u.createdAt, locale)}</dd></div></dl>
              {u.role === "ADMIN" ? <span className="w-44 font-semibold text-muted-foreground max-sm:hidden" /> : <AccessSwitch id={u.id} name={u.name} on={Boolean(u.premiumAt)} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
