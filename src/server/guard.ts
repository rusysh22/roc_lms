import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { deviceOf } from "@/lib/device";
import { type GuardKind, guardKinds, judge, netOf } from "@/lib/guard";
import { addDays, jakartaDay } from "@/lib/progress";
import type { Range } from "@/lib/traffic";
import { ipOf, scramble } from "./address";
import { db } from "./db";

export const KEEP_DAYS = 90;
/** Writes down one event. Never throws, because keeping a diary must not break what it watches. */
export async function note(kind: GuardKind, headers: Headers, target = "") {
  try {
    const ip = ipOf(headers), agent = headers.get("user-agent") ?? "";
    const row = { kind, who: scramble("guard", ip || agent), target: target.slice(0, 80), net: netOf(ip), device: deviceOf(agent) ?? "" };
    await db().$executeRaw`
      INSERT INTO "SecurityEvent" (id, hour, kind, who, target, net, device) VALUES (gen_random_uuid()::text, date_trunc('hour', now()), ${row.kind}, ${row.who}, ${row.target}, ${row.net}, ${row.device})
      ON CONFLICT (hour, kind, who, target) DO UPDATE SET hits = "SecurityEvent".hits + 1, "lastAt" = now(), device = EXCLUDED.device`;
  } catch (e) {
    console.error("Security event was not saved", e instanceof Error ? e.message : e);
  }
}

/** An owner signed in. A place never seen before is written down as such, except the very first one. */
export async function noteOwner(userId: string, headers: Headers) {
  try {
    const who = scramble("guard", ipOf(headers) || (headers.get("user-agent") ?? ""));
    const [any, here] = await Promise.all([db().securityEvent.count({ where: { kind: { in: ["owner", "ownerNew"] }, target: userId } }), db().securityEvent.count({ where: { kind: { in: ["owner", "ownerNew"] }, target: userId, who } })]);
    await note(any && !here ? "ownerNew" : "owner", headers, userId);
  } catch (e) {
    console.error("Security event was not saved", e instanceof Error ? e.message : e);
  }
}

const SHARED = 4;
export type SharedAccount = { id: string; name: string; email: string; places: number; devices: number };
/** Accounts that signed in from many places within a week, which often means a shared password. */
const sharedAccounts = () => db().$queryRaw<SharedAccount[]>`
  SELECT u.id, u.name, u.email, COUNT(DISTINCT s."ipAddress")::int AS places, COUNT(DISTINCT s."userAgent")::int AS devices
  FROM "Session" s JOIN "User" u ON u.id = s."userId"
  WHERE u.role <> 'ADMIN' AND s."createdAt" > now() - interval '7 days' AND s."ipAddress" <> ''
  GROUP BY u.id HAVING COUNT(DISTINCT s."ipAddress") >= ${SHARED} ORDER BY places DESC, u.id LIMIT 20`;

export async function security(range: Range, kind: GuardKind | "all") {
  const q = db(), from = addDays(jakartaDay(), 1 - range);
  const since = Prisma.sql`"lastAt" >= (${from}::date::timestamp AT TIME ZONE 'Asia/Jakarta')`;
  const last = Prisma.sql`"lastAt" > now() - interval '1 day'`;
  const [totals, days, [now], sources, events, shared, [owners]] = await Promise.all([
    q.$queryRaw<{ kind: GuardKind; n: number }[]>`SELECT kind, SUM(hits)::int AS n FROM "SecurityEvent" WHERE ${since} GROUP BY 1`,
    q.$queryRaw<{ day: string; login: number; limit: number }[]>`
      SELECT to_char("lastAt" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day, COALESCE(SUM(hits) FILTER (WHERE kind = 'login'), 0)::int AS login, COALESCE(SUM(hits) FILTER (WHERE kind = 'limit'), 0)::int AS limit
      FROM "SecurityEvent" WHERE ${since} AND kind IN ('login', 'limit') GROUP BY 1`,
    q.$queryRaw<{ logins: number; worstAccount: number; worstSource: number; ownerNew: number; studio: number; hook: number; worstCert: number }[]>`
      SELECT COALESCE((SELECT SUM(hits) FROM "SecurityEvent" WHERE ${last} AND kind = 'login'), 0)::int AS logins,
        COALESCE((SELECT MAX(n) FROM (SELECT SUM(hits) AS n FROM "SecurityEvent" WHERE ${last} AND kind = 'login' AND target <> '' GROUP BY target) a), 0)::int AS "worstAccount",
        COALESCE((SELECT MAX(n) FROM (SELECT SUM(hits) AS n FROM "SecurityEvent" WHERE ${last} AND kind IN ('login', 'limit') GROUP BY who) b), 0)::int AS "worstSource",
        (SELECT COUNT(*) FROM "SecurityEvent" WHERE "lastAt" > now() - interval '7 days' AND kind = 'ownerNew')::int AS "ownerNew",
        COALESCE((SELECT SUM(hits) FROM "SecurityEvent" WHERE ${last} AND kind = 'studio' AND target <> ''), 0)::int AS studio,
        COALESCE((SELECT SUM(hits) FROM "SecurityEvent" WHERE ${last} AND kind = 'hook'), 0)::int AS hook,
        COALESCE((SELECT MAX(n) FROM (SELECT SUM(hits) AS n FROM "SecurityEvent" WHERE ${last} AND kind IN ('cert', 'file') GROUP BY who) c), 0)::int AS "worstCert"`,
    q.$queryRaw<{ who: string; net: string; kinds: GuardKind[]; n: number; last: Date }[]>`
      SELECT who, MAX(net) AS net, array_agg(DISTINCT kind) AS kinds, SUM(hits)::int AS n, MAX("lastAt") AS last
      FROM "SecurityEvent" WHERE ${since} AND kind NOT IN ('owner', 'ownerNew') GROUP BY who ORDER BY n DESC, last DESC LIMIT 8`,
    q.securityEvent.findMany({ where: { lastAt: { gte: new Date(`${from}T00:00:00+07:00`) }, ...(kind !== "all" && { kind }) }, orderBy: { lastAt: "desc" }, take: 60 }),
    sharedAccounts(),
    q.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM "User" WHERE role = 'ADMIN'`,
  ]);
  const people = new Map((await q.user.findMany({ where: { id: { in: [...new Set(events.map((e) => e.target))] } }, select: { id: true, name: true, email: true } })).map((u) => [u.id, u]));
  return {
    totals: Object.fromEntries(guardKinds.map((k) => [k, totals.find((t) => t.kind === k)?.n ?? 0])) as Record<GuardKind, number>,
    days: Array.from({ length: range }, (_, i) => { const day = addDays(from, i), d = days.find((x) => x.day === day); return { day, login: d?.login ?? 0, limit: d?.limit ?? 0 }; }),
    findings: judge({ ...now, shared: shared.length }), sources, shared, owners: owners.n,
    events: events.map((e) => ({ ...e, person: people.get(e.target) ?? null })),
  };
}
