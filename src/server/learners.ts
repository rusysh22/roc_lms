import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { LearnerFilters, LearnerStatus } from "@/lib/learner-filters";
import { addDays, jakartaDay } from "@/lib/progress";
import { db } from "./db";

type Row = { id: string; name: string; email: string; role: string; avatar: string | null; premiumAt: Date | null; premiumUntil: Date | null; createdAt: Date; points: number; last: string | null; waiting: boolean };

const base = Prisma.sql`
  SELECT u.id, u.name, u.email, u.role::text AS role, u.avatar, u."premiumAt", u."premiumUntil", u."createdAt", COALESCE(p.points, 0)::int AS points, a.last,
    EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.status = 'PENDING') AS waiting
  FROM "User" u
  LEFT JOIN (SELECT "userId", SUM(points) AS points FROM "PointEntry" GROUP BY 1) p ON p."userId" = u.id
  LEFT JOIN (SELECT "userId", MAX(day) AS last FROM "ActivityDay" GROUP BY 1) a ON a."userId" = u.id`;

const open = Prisma.sql`("premiumAt" IS NOT NULL AND ("premiumUntil" IS NULL OR "premiumUntil" > now()))`;
const is: Record<LearnerStatus, Prisma.Sql> = {
  all: Prisma.sql`TRUE`,
  paid: Prisma.sql`(role <> 'ADMIN' AND ${open})`,
  free: Prisma.sql`(role <> 'ADMIN' AND NOT ${open})`,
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

/** Prisma filter for people whose full access is open right now. */
export const openNow = (now = new Date()) => ({ premiumAt: { not: null }, OR: [{ premiumUntil: null }, { premiumUntil: { gt: now } }] });

/** Opens or removes full access. Owners are never touched, and people who already have it keep their date. */
export async function changeAccess(target: { ids: string[] } | { filters: LearnerFilters }, on: boolean) {
  const who = "ids" in target
    ? { id: { in: target.ids } }
    : { id: { in: (await db().$queryRaw<{ id: string }[]>`WITH people AS (${base}) SELECT id FROM people WHERE ${matches(target.filters)} AND ${is[target.filters.status]}`).map((r) => r.id) } };
  const now = new Date();
  if (on) return (await db().user.updateMany({ where: { ...who, role: "LEARNER", NOT: openNow(now) }, data: { premiumAt: now, premiumUntil: null, byLicense: false } })).count;
  return db().$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({ where: { ...who, role: "LEARNER", ...openNow(now) }, data: { premiumAt: null, premiumUntil: null, byLicense: false } });
    // Otherwise the next license check would open it again. The learner may still enter a key later.
    await tx.license.deleteMany({ where: { user: { ...who, role: "LEARNER" } } });
    return count;
  });
}
