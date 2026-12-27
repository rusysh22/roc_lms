import "server-only";
import { aboutOf, askKeys } from "@/content/about";
import { Prisma } from "@/generated/prisma/client";
import { hasAccess } from "@/lib/billing";
import { deviceOf } from "@/lib/device";
import { addDays, jakartaDay } from "@/lib/progress";
import { db } from "./db";
import { snapshot } from "./progress";

/** Steps of a learner. Each one is checked by itself, because the owner can give access without an order. */
export const stages = ["joined", "active", "solved", "ordered", "paid"] as const;
export type Stage = (typeof stages)[number];

/** Everything the owner may know about one learner. License keys, tokens, and IP addresses stay on the server. */
export async function learnerDetail(id: string) {
  const user = await db().user.findUnique({
    where: { id },
    include: {
      orders: { orderBy: { createdAt: "desc" } }, certificates: { orderBy: { issuedAt: "desc" } }, badges: { orderBy: { earnedAt: "desc" } },
      license: { select: { status: true, expiresAt: true, checkedAt: true } }, accounts: { select: { providerId: true } },
      sessions: { where: { expiresAt: { gt: new Date() } }, orderBy: { updatedAt: "desc" }, select: { userAgent: true, updatedAt: true } },
    },
  });
  if (!user) return null;
  const s = await snapshot(id);
  const hours = await db().$queryRaw<{ hour: number; n: number }[]>`
    SELECT EXTRACT(HOUR FROM "createdAt" AT TIME ZONE 'Asia/Jakarta')::int AS hour, COUNT(*)::int AS n FROM "PointEntry" WHERE "userId" = ${id} GROUP BY 1`;
  const paidOrders = user.orders.filter((x) => x.status === "PAID");
  const reached: Record<Stage, boolean> = { joined: true, active: s.days.size > 0, solved: s.solved.size > 0, ordered: user.orders.length > 0, paid: hasAccess(user) };
  const devices = new Map<string, Date>();
  for (const x of user.sessions) { const name = deviceOf(x.userAgent); if (name && !devices.has(name)) devices.set(name, x.updatedAt); }
  return {
    user, s, reached, about: aboutOf(user.about), google: user.accounts.some((a) => a.providerId === "google"), devices: [...devices],
    spent: paidOrders.reduce((sum, x) => sum + x.amount, 0),
    hours: Array.from({ length: 24 }, (_, h) => hours.find((x) => x.hour === h)?.n ?? 0),
    /** Where this learner struggled most, by tries, hints, and opened answers. */
    hard: s.practices.map((p) => ({ ...p, weight: p.attempts + p.hintsOpened * 2 + (p.solutionSeen ? 5 : 0) + (p.solvedAt ? 0 : 2) })).filter((p) => p.attempts > 1 || p.hintsOpened > 0 || p.solutionSeen).sort((a, b) => b.weight - a.weight).slice(0, 8),
    hints: s.practices.reduce((n, p) => n + p.hintsOpened, 0), solutions: s.practices.filter((p) => p.solutionSeen).length, tries: s.practices.reduce((n, p) => n + p.attempts, 0),
  };
}

const open = Prisma.sql`(u."premiumAt" IS NOT NULL AND (u."premiumUntil" IS NULL OR u."premiumUntil" > now()))`;
const learner = Prisma.sql`u.role <> 'ADMIN'`;
export type Share = { v: string; n: number; paid: number };

/** The whole audience in numbers. Owners are left out. */
export async function market() {
  const q = db();
  const month = jakartaDay().slice(0, 7);
  const first = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 12, 1)).toISOString().slice(0, 7);
  const [[funnel], answers, cities, joined, methods, hard, starts, hours, [money], [active]] = await Promise.all([
    q.$queryRaw<Record<Stage, number>[]>`
      WITH p AS (SELECT ${open} AS paid, EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id) AS ordered,
          EXISTS (SELECT 1 FROM "PracticeProgress" x WHERE x."userId" = u.id AND x."solvedAt" IS NOT NULL) AS solved,
          EXISTS (SELECT 1 FROM "ActivityDay" a WHERE a."userId" = u.id) AS active FROM "User" u WHERE ${learner})
      SELECT COUNT(*)::int AS joined, COUNT(*) FILTER (WHERE active)::int AS active, COUNT(*) FILTER (WHERE solved)::int AS solved,
        COUNT(*) FILTER (WHERE ordered)::int AS ordered, COUNT(*) FILTER (WHERE paid)::int AS paid FROM p`,
    q.$queryRaw<(Share & { k: string })[]>`
      SELECT e.key AS k, e.value AS v, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ${open})::int AS paid
      FROM "User" u, jsonb_each_text(CASE WHEN jsonb_typeof(u.about) = 'object' THEN u.about ELSE '{}'::jsonb END) e
      WHERE ${learner} AND e.key IN (${Prisma.join(askKeys)}) GROUP BY 1, 2 ORDER BY n DESC, v`,
    q.$queryRaw<Share[]>`
      SELECT initcap(u.about->>'city') AS v, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ${open})::int AS paid
      FROM "User" u WHERE ${learner} AND u.about->>'city' <> '' GROUP BY 1 ORDER BY n DESC, v LIMIT 10`,
    q.$queryRaw<{ v: string; n: number }[]>`SELECT to_char(u."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS v, COUNT(*)::int AS n FROM "User" u WHERE ${learner} AND to_char(u."createdAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') >= ${first} GROUP BY 1`,
    q.$queryRaw<Share[]>`
      SELECT CASE WHEN EXISTS (SELECT 1 FROM "Account" a WHERE a."userId" = u.id AND a."providerId" = 'google') THEN 'google' ELSE 'email' END AS v, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ${open})::int AS paid
      FROM "User" u WHERE ${learner} GROUP BY 1 ORDER BY n DESC`,
    q.$queryRaw<{ id: string; tried: number; solved: number; tries: number; seen: number }[]>`
      SELECT p."exerciseId" AS id, COUNT(*)::int AS tried, COUNT(p."solvedAt")::int AS solved, ROUND(AVG(p.attempts), 1)::float AS tries, COUNT(*) FILTER (WHERE p."solutionSeen")::int AS seen
      FROM "PracticeProgress" p JOIN "User" u ON u.id = p."userId" WHERE ${learner} AND p.attempts > 0
      GROUP BY 1 ORDER BY COUNT(p."solvedAt")::float / COUNT(*), AVG(p.attempts) DESC, tried DESC LIMIT 10`,
    q.$queryRaw<Share[]>`SELECT u."startCourse" AS v, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ${open})::int AS paid FROM "User" u WHERE ${learner} AND u."startCourse" IS NOT NULL GROUP BY 1 ORDER BY n DESC, v LIMIT 8`,
    q.$queryRaw<{ hour: number; n: number }[]>`SELECT EXTRACT(HOUR FROM p."createdAt" AT TIME ZONE 'Asia/Jakarta')::int AS hour, COUNT(*)::int AS n FROM "PointEntry" p JOIN "User" u ON u.id = p."userId" WHERE ${learner} GROUP BY 1`,
    q.$queryRaw<{ sum: number; buyers: number }[]>`SELECT COALESCE(SUM(o.amount), 0)::float AS sum, COUNT(DISTINCT o."userId")::int AS buyers FROM "Order" o JOIN "User" u ON u.id = o."userId" WHERE ${learner} AND o.status = 'PAID'`,
    q.$queryRaw<{ n: number }[]>`SELECT COUNT(DISTINCT a."userId")::int AS n FROM "ActivityDay" a JOIN "User" u ON u.id = a."userId" WHERE ${learner} AND a.day >= ${addDays(jakartaDay(), -29)}`,
  ]);
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(Number(first.slice(0, 4)), Number(first.slice(5)) - 1 + i, 1)).toISOString().slice(0, 7));
  return {
    funnel, cities, methods, hard, starts, money, active: active.n,
    answers: Object.fromEntries(askKeys.map((k) => [k, answers.filter((a) => a.k === k)])) as unknown as Record<(typeof askKeys)[number], Share[]>,
    joined: months.map((m) => ({ month: m, n: joined.find((j) => j.v === m)?.n ?? 0 })),
    hours: Array.from({ length: 24 }, (_, h) => hours.find((x) => x.hour === h)?.n ?? 0),
  };
}
