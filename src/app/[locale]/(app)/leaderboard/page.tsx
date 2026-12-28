import type { Metadata } from "next";
import Link from "next/link";
import { Ninja } from "@/components/ninja";
import { NinjaCardButton } from "@/components/ninja-card";
import { ScrollBox } from "@/components/pager";
import { PageHead } from "@/components/ui";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { jakartaDay, levelFor } from "@/lib/progress";
import { db } from "@/server/db";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ period?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.board.title };
}
type Row = { id: string; name: string; avatar: string | null; points: number; total: number; rank: number };

export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  const all = (await searchParams).period === "all";
  const t = messages[locale];
  const user = await getUser();
  const since = all ? new Date(0) : new Date(`${jakartaDay().slice(0, 7)}-01T00:00:00+07:00`);
  const me = user?.id ?? "";
  // Top 50, plus the viewer when they rank lower. Many equal scores never push the viewer off the list.
  const rows = await db().$queryRaw<Row[]>`
    WITH board AS (
      SELECT u.id, u.name, u.avatar,
        SUM(p.points) FILTER (WHERE p."createdAt" >= ${since})::int AS points,
        SUM(p.points)::int AS total
      FROM "PointEntry" p JOIN "User" u ON u.id = p."userId"
      WHERE u."showOnLeaderboard"
      GROUP BY u.id
    ), ranked AS (
      SELECT *, RANK() OVER (ORDER BY points DESC)::int AS rank FROM board WHERE points > 0
    )
    SELECT * FROM (SELECT * FROM ranked WHERE rank <= 50 OR id = ${me} ORDER BY (id = ${me}) DESC, rank, name LIMIT 60) shown ORDER BY rank, name`;
  const medal = ["bg-points text-surface", "bg-border-strong", "bg-points-soft text-points"];
  return (
    <div className="wrap max-w-3xl">
      <PageHead title={t.board.title} />
      <nav aria-label={t.board.title} className="flex gap-6 border-b">
        {[[false, t.board.month, ""], [true, t.board.all, "?period=all"]].map(([on, label, query]) => (
          <Link key={String(label)} href={`/${locale}/leaderboard${query}`} aria-current={on === all ? "page" : undefined} className="-mb-px flex min-h-11 items-center border-b-3 border-transparent font-semibold text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground">{label}</Link>
        ))}
      </nav>
      {user && !user.showOnLeaderboard && <p className="mt-4 text-muted-foreground">{t.board.hidden} <Link className="link" href={`/${locale}/settings`}>{t.user.settings}</Link></p>}
      {rows.length ? (
        <ScrollBox className="panel mt-6">
        <table className="w-full border-separate border-spacing-0 tabular-nums">
          <thead className="sticky top-0 z-10 bg-surface text-left text-sm text-muted-foreground">
            <tr className="[&>th]:border-b [&>th]:px-4 [&>th]:py-3 [&>th]:font-medium"><th scope="col" className="w-20">{t.board.rank}</th><th scope="col">{t.board.name}</th><th scope="col" className="text-right">{t.dash.level}</th><th scope="col" className="text-right first-letter:uppercase">{t.points}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`[&>td]:border-b [&>td]:px-4 [&>td]:py-3 last:[&>td]:border-b-0 ${r.id === me ? "bg-primary-soft font-semibold" : ""}`}>
                <td><span className={`inline-flex size-8 items-center justify-center rounded-sm font-bold ${medal[r.rank - 1] ?? ""}`}>{r.rank}</span></td>
                <td className="max-w-40"><NinjaCardButton id={r.id} className="flex min-h-11 max-w-full items-center gap-3 text-left font-semibold hover:text-primary-text"><Ninja look={ninjaOf(r)} className="size-10" /><span className="truncate">{r.name}</span>{r.id === me && <span className="text-primary-text">({t.board.you})</span>}</NinjaCardButton></td>
                <td className="text-right">{levelFor(r.total).level}</td>
                <td className="text-right font-bold text-points">{r.points.toLocaleString(locale === "id" ? "id-ID" : "en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </ScrollBox>
      ) : <p className="mt-8 text-muted-foreground">{t.board.empty} <Link className="link" href={`/${locale}/practice`}>{t.practice.title}</Link></p>}
    </div>
  );
}
