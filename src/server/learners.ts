import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { LearnerFilters, LearnerStatus } from "@/lib/learner-filters";
import { addDays, jakartaDay } from "@/lib/progress";
import { db } from "./db";

type Row = { id: string; name: string; email: string; role: string; avatar: string | null; premiumAt: Date | null; createdAt: Date; points: number; last: string | null; waiting: boolean };

const base = Prisma.sql`
  SELECT u.id, u.name, u.email, u.role::text AS role, u.avatar, u."premiumAt", u."createdAt", COALESCE(p.points, 0)::int AS points, a.last,
    EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.status = 'PENDING') AS waiting
  FROM "User" u
  LEFT JOIN (SELECT "userId", SUM(points) AS points FROM "PointEntry" GROUP BY 1) p ON p."userId" = u.id
  LEFT JOIN (SELECT "userId", MAX(day) AS last FROM "ActivityDay" GROUP BY 1) a ON a."userId" = u.id`;

const is: Record<LearnerStatus, Prisma.Sql> = {
  all: Prisma.sql`TRUE`,
  paid: Prisma.sql`(role <> 'ADMIN' AND "premiumAt" IS NOT NULL)`,
  free: Prisma.sql`(role <> 'ADMIN' AND "premiumAt" IS NULL)`,
  waiting: Prisma.sql`(role <> 'ADMIN' AND waiting)`,
  owner: Prisma.sql`role = 'ADMIN'`,
};
function matches({ q, activity }: Pick<LearnerFilters, "q" | "activity">) {
  const today = jakartaDay();
  const text = q.toLowerCase();
  const active = {
    any: Prisma.sql`TRUE`,
    week: Prisma.sql`last >= ${addDays(today, -6)}`,
    idle: Prisma.sql`last < ${addDays(today, -29)}`,
    never: Prisma.sql`last IS NULL`,
  }[activity];
  return Prisma.sql`(${text} = '' OR strpos(lower(name), ${text}) > 0 OR strpos(lower(email), ${text}) > 0) AND ${active}`;
}
const order = {
  joined: Prisma.sql`"createdAt"`, active: Prisma.sql`last`, points: Prisma.sql`points`, name: Prisma.sql`lower(name)`,
} satisfies Record<LearnerFilters["sort"], Prisma.Sql>;

export async function listLearners(f: LearnerFilters) {
  const where = matches(f);
  const [counts] = await db().$queryRaw<Record<LearnerStatus, number>[]>`
    WITH people AS (${base})
    SELECT COUNT(*)::int AS "all", COUNT(*) FILTER (WHERE ${is.paid})::int AS paid, COUNT(*) FILTER (WHERE ${is.free})::int AS free,
      COUNT(*) FILTER (WHERE ${is.waiting})::int AS waiting, COUNT(*) FILTER (WHERE ${is.owner})::int AS owner
    FROM people WHERE ${where}`;
  const total = counts[f.status];
  const pages = Math.max(1, Math.ceil(total / f.size));
  const page = Math.min(f.page, pages);
  // Someone who was never active counts as the least active.
  const dir = f.dir === "asc" ? Prisma.sql`ASC NULLS FIRST` : Prisma.sql`DESC NULLS LAST`;
  const rows = await db().$queryRaw<Row[]>`
    WITH people AS (${base})
    SELECT * FROM people WHERE ${where} AND ${is[f.status]}
    ORDER BY ${order[f.sort]} ${dir}, id LIMIT ${f.size} OFFSET ${(page - 1) * f.size}`;
  return { rows, counts, total, page, pages };
}

/** Opens or removes full access. Owners are never touched, and people who already have it keep their date. */
export async function changeAccess(target: { ids: string[] } | { filters: LearnerFilters }, on: boolean) {
  const who = "ids" in target
    ? { id: { in: target.ids } }
    : { id: { in: (await db().$queryRaw<{ id: string }[]>`WITH people AS (${base}) SELECT id FROM people WHERE ${matches(target.filters)} AND ${is[target.filters.status]}`).map((r) => r.id) } };
  const { count } = await db().user.updateMany({ where: { ...who, role: "LEARNER", premiumAt: on ? null : { not: null } }, data: { premiumAt: on ? new Date() : null } });
  return count;
}
