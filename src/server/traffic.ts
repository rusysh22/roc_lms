import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { type Heat, HOT, type LeadFilters, type LeadStage, type Signal, signalKeys, signals, WARM } from "@/lib/leads";
import { addDays, jakartaDay } from "@/lib/progress";
import type { Range } from "@/lib/traffic";
import { db } from "./db";

const learner = Prisma.sql`u.role <> 'ADMIN'`;
const open = Prisma.sql`(u."premiumAt" IS NOT NULL AND (u."premiumUntil" IS NULL OR u."premiumUntil" > now()))`;
/** From the first moment of one day in Jakarta until the first moment of another. */
const within = (column: Prisma.Sql, from: string, to: string) => Prisma.sql`(${column} >= (${from}::date::timestamp AT TIME ZONE 'Asia/Jakarta') AND ${column} < (${to}::date::timestamp AT TIME ZONE 'Asia/Jakarta'))`;

export const webSteps = ["visitors", "tried", "pricing", "joined", "ordered", "paid"] as const;
export type WebStep = (typeof webSteps)[number];
type Totals = Record<WebStep, number> & { views: number; income: number };

async function totals(from: string, to: string) {
  const [[v], [u], [o]] = await Promise.all([
    db().$queryRaw<{ visitors: number; views: number; tried: number; pricing: number }[]>`SELECT COUNT(*)::int AS visitors, COALESCE(SUM(views), 0)::int AS views, COUNT(*) FILTER (WHERE tried)::int AS tried, COUNT(*) FILTER (WHERE pricing)::int AS pricing FROM "Visit" WHERE day >= ${from} AND day < ${to}`,
    db().$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM "User" u WHERE ${learner} AND ${within(Prisma.sql`u."createdAt"`, from, to)}`,
    db().$queryRaw<{ ordered: number; paid: number; income: number }[]>`SELECT COUNT(*)::int AS ordered, COUNT(*) FILTER (WHERE o.status = 'PAID')::int AS paid, COALESCE(SUM(o.amount) FILTER (WHERE o.status = 'PAID'), 0)::float AS income FROM "Order" o WHERE o.amount > 0 AND ${within(Prisma.sql`o."createdAt"`, from, to)}`,
  ]);
  return { ...v, joined: u.n, ...o } satisfies Totals;
}

export type SourceRow = { source: string; visitors: number; tried: number; pricing: number; joined: number; paid: number; income: number };
export type CampaignRow = { campaign: string; source: string; medium: string; visitors: number; joined: number; paid: number; income: number };

/** Visits, where they came from, and what became of them. */
export async function traffic(range: Range) {
  const q = db(), end = addDays(jakartaDay(), 1), from = addDays(end, -range), before = addDays(from, -range);
  const cohort = Prisma.sql`
    SELECT u.origin, EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.status = 'PAID' AND o.amount > 0) AS paid,
      COALESCE((SELECT SUM(o.amount) FROM "Order" o WHERE o."userId" = u.id AND o.status = 'PAID'), 0)::float AS income
    FROM "User" u WHERE ${learner} AND u.origin IS NOT NULL AND ${within(Prisma.sql`u."createdAt"`, from, end)}`;
  const [now, past, days, seen, became, campaigns, pages, devices] = await Promise.all([
    totals(from, end), totals(before, from),
    q.$queryRaw<{ day: string; n: number }[]>`SELECT day, COUNT(*)::int AS n FROM "Visit" WHERE day >= ${from} GROUP BY 1`,
    q.$queryRaw<{ source: string; visitors: number; tried: number; pricing: number }[]>`SELECT source, COUNT(*)::int AS visitors, COUNT(*) FILTER (WHERE tried)::int AS tried, COUNT(*) FILTER (WHERE pricing)::int AS pricing FROM "Visit" WHERE day >= ${from} GROUP BY 1`,
    q.$queryRaw<{ source: string; joined: number; paid: number; income: number }[]>`WITH c AS (${cohort}) SELECT origin->>'source' AS source, COUNT(*)::int AS joined, COUNT(*) FILTER (WHERE paid)::int AS paid, SUM(income)::float AS income FROM c GROUP BY 1`,
    q.$queryRaw<CampaignRow[]>`
      WITH c AS (${cohort}), v AS (SELECT campaign, source, medium, COUNT(*)::int AS visitors FROM "Visit" WHERE day >= ${from} AND campaign <> '' GROUP BY 1, 2, 3),
        j AS (SELECT origin->>'campaign' AS campaign, origin->>'source' AS source, origin->>'medium' AS medium, COUNT(*)::int AS joined, COUNT(*) FILTER (WHERE paid)::int AS paid, SUM(income)::float AS income FROM c WHERE origin->>'campaign' <> '' GROUP BY 1, 2, 3)
      SELECT campaign, source, medium, COALESCE(v.visitors, 0)::int AS visitors, COALESCE(j.joined, 0)::int AS joined, COALESCE(j.paid, 0)::int AS paid, COALESCE(j.income, 0)::float AS income
      FROM v FULL JOIN j USING (campaign, source, medium) ORDER BY visitors DESC, campaign LIMIT 30`,
    q.$queryRaw<{ path: string; n: number }[]>`SELECT path, SUM(views)::int AS n FROM "PageDay" WHERE day >= ${from} GROUP BY 1 ORDER BY n DESC, path LIMIT 10`,
    q.$queryRaw<{ device: string; n: number }[]>`SELECT device, COUNT(*)::int AS n FROM "Visit" WHERE day >= ${from} GROUP BY 1 ORDER BY n DESC`,
  ]);
  const names = [...new Set([...seen, ...became].map((x) => x.source))];
  const sources: SourceRow[] = names.map((source) => ({ source, visitors: 0, tried: 0, pricing: 0, joined: 0, paid: 0, income: 0, ...seen.find((x) => x.source === source), ...became.find((x) => x.source === source) })).sort((a, b) => b.visitors - a.visitors || b.joined - a.joined);
  return { now, past, days: Array.from({ length: range }, (_, i) => { const day = addDays(from, i); return { day, n: days.find((d) => d.day === day)?.n ?? 0 }; }), sources, campaigns, pages, devices };
}

/** Signals of everyone without full access. Contact needs consent, a number, and an age that is not under 18. */
const lead = () => {
  const today = jakartaDay();
  return Prisma.sql`
  SELECT u.id, u.name, u.email, u.about, u.origin, u."createdAt", u."leadStage" AS stage, a.last,
    COALESCE(u.origin->>'source', '') AS source,
    COALESCE(u.about->>'contact' = 'true' AND COALESCE(u.about->>'phone', '') <> '' AND COALESCE(u.about->>'age', '') <> 'u18', FALSE) AS contact,
    EXISTS (SELECT 1 FROM "Order" o WHERE o."userId" = u.id AND o.status = 'PENDING') AS waiting,
    COALESCE(u."pricingAt" > now() - interval '14 days', FALSE) AS pricing,
    COALESCE(a.last >= ${addDays(today, -6)}, FALSE) AS active,
    COALESCE(p.solved >= 3, FALSE) AS solved,
    u."premiumAt" IS NOT NULL AS lapsed
  FROM "User" u
  LEFT JOIN (SELECT "userId", MAX(day) AS last FROM "ActivityDay" GROUP BY 1) a ON a."userId" = u.id
  LEFT JOIN (SELECT "userId", COUNT("solvedAt") AS solved FROM "PracticeProgress" GROUP BY 1) p ON p."userId" = u.id
  WHERE ${learner} AND NOT ${open}`;
};
const people = () => Prisma.sql`
  WITH raw AS (${lead()}), people AS (SELECT *, (${Prisma.join(signalKeys.map((k) => Prisma.sql`CASE WHEN ${Prisma.raw(`"${k}"`)} THEN ${signals[k]}::int ELSE 0 END`), " + ")})::int AS score FROM raw)`;
const heat: Record<"all" | Heat, Prisma.Sql> = { all: Prisma.sql`TRUE`, hot: Prisma.sql`score >= ${HOT}`, warm: Prisma.sql`(score >= ${WARM} AND score < ${HOT})`, cool: Prisma.sql`score < ${WARM}` };
function matches(f: LeadFilters) {
  const text = f.q.toLowerCase();
  return Prisma.sql`(${text} = '' OR strpos(lower(name), ${text}) > 0 OR strpos(lower(email), ${text}) > 0) AND (${f.stage} = 'all' OR stage = ${f.stage}) AND (${f.source} = 'all' OR source = ${f.source}) AND (${f.contact} = 'any' OR contact)`;
}
const sorts = { score: Prisma.sql`score`, joined: Prisma.sql`"createdAt"`, last: Prisma.sql`last` } satisfies Record<LeadFilters["sort"], Prisma.Sql>;
export type LeadRecord = Record<Signal, boolean> & { id: string; name: string; email: string; about: unknown; origin: unknown; createdAt: Date; stage: LeadStage; last: string | null; contact: boolean; score: number };

export async function listLeads(f: LeadFilters) {
  const where = matches(f);
  const [[counts], sources] = await Promise.all([
    db().$queryRaw<Record<"all" | Heat, number>[]>`${people()} SELECT COUNT(*)::int AS "all", COUNT(*) FILTER (WHERE ${heat.hot})::int AS hot, COUNT(*) FILTER (WHERE ${heat.warm})::int AS warm, COUNT(*) FILTER (WHERE ${heat.cool})::int AS cool FROM people WHERE ${where}`,
    db().$queryRaw<{ source: string }[]>`SELECT DISTINCT origin->>'source' AS source FROM "User" WHERE origin IS NOT NULL ORDER BY 1 LIMIT 60`,
  ]);
  const total = counts[f.heat], pages = Math.max(1, Math.ceil(total / f.size)), page = Math.min(f.page, pages);
  const dir = f.dir === "asc" ? Prisma.sql`ASC NULLS FIRST` : Prisma.sql`DESC NULLS LAST`;
  const rows = await db().$queryRaw<LeadRecord[]>`${people()} SELECT * FROM people WHERE ${where} AND ${heat[f.heat]} ORDER BY ${sorts[f.sort]} ${dir}, last DESC NULLS LAST, id LIMIT ${f.size} OFFSET ${(page - 1) * f.size}`;
  return { rows, counts, total, page, pages, sources: sources.map((s) => s.source) };
}
/** Only people who allowed it. The file leaves the site, so this is checked here and not in the page. */
export const contactableLeads = (f: LeadFilters) => db().$queryRaw<LeadRecord[]>`${people()} SELECT * FROM people WHERE ${matches({ ...f, contact: "yes" })} AND ${heat[f.heat]} ORDER BY score DESC, id LIMIT 5000`;
