import "server-only";
import { functionDocs } from "@/content/functions";
import type { Prisma } from "@/generated/prisma/client";
import { addDays, jakartaDay } from "@/lib/progress";
import { type Arrival, deviceKind, isBot, type Origin, originOf, pageOf, readOrigin } from "@/lib/traffic";
import { ipOf, scramble } from "./address";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { KEEP_DAYS } from "./guard";
import type { CurrentUser } from "./user";

/** A little over a year, so a month can be compared with the same month last year. */
const VISIT_DAYS = 400;
const store = globalThis as unknown as { swept?: string };
/** Old rows leave once a day, with the first visit of that day. */
async function sweep(day: string) {
  if (store.swept === day) return;
  store.swept = day;
  const old = addDays(day, -VISIT_DAYS);
  await Promise.all([db().visit.deleteMany({ where: { day: { lt: old } } }), db().pageDay.deleteMany({ where: { day: { lt: old } } }), db().securityEvent.deleteMany({ where: { lastAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } })]);
}

const home = () => new URL(process.env.BETTER_AUTH_URL ?? "http://localhost").hostname;
async function write(headers: Headers, o: Origin, v: { path: string; view: boolean; tried: boolean; member: boolean }) {
  const agent = headers.get("user-agent") ?? "", day = jakartaDay();
  const visitor = scramble("visit", day, ipOf(headers), agent), pricing = v.path === "/pricing";
  // One trip for both counts, because the database may be in another building.
  await db().$executeRaw`
    WITH page AS (INSERT INTO "PageDay" (day, path) SELECT ${day}, ${v.path} WHERE ${v.view} ON CONFLICT (day, path) DO UPDATE SET views = "PageDay".views + 1)
    INSERT INTO "Visit" (day, visitor, source, medium, campaign, landing, device, views, tried, pricing, member)
    VALUES (${day}, ${visitor}, ${o.source}, ${o.medium}, ${o.campaign}, ${v.path}, ${deviceKind(agent)}, ${v.view ? 1 : 0}, ${v.tried}, ${pricing}, ${v.member})
    ON CONFLICT (day, visitor) DO UPDATE SET views = LEAST("Visit".views + EXCLUDED.views, 9999), tried = "Visit".tried OR EXCLUDED.tried, pricing = "Visit".pricing OR EXCLUDED.pricing, member = "Visit".member OR EXCLUDED.member`;
  await sweep(day);
}

/** A page was opened, or the demo was answered. Robots and owners do not count. */
export async function visit(headers: Headers, user: CurrentUser | null, body: { path: string; now: Arrival; first?: Arrival; tried?: boolean }) {
  if (isBot(headers.get("user-agent") ?? "") || user?.role === "ADMIN") return;
  const c = await getCatalog();
  const path = pageOf(body.path, (section, slug) => (section === "content" ? c.talks.some((t) => t.slug === slug) : section === "functions" ? functionDocs.some((f) => f.name.toLowerCase() === slug.toLowerCase()) : section === "practice" ? Boolean(c.exercise(slug)) : Boolean(c.all.some((x) => x.slug === slug))));
  if (!path) return;
  await write(headers, originOf(body.now, home()), { path, view: !body.tried, tried: Boolean(body.tried), member: Boolean(user) });
  if (!user) return;
  const first = body.first && originOf(body.first, home());
  // Kept once, and only for a fresh account: an old learner who clicks an ad did not come from that ad.
  const fresh = !readOrigin(user.origin) && Date.now() - user.createdAt.getTime() < 86_400_000;
  const data: Prisma.UserUpdateInput = { ...(path === "/pricing" && { pricingAt: new Date() }), ...(fresh && first && { origin: first }) };
  if (Object.keys(data).length) await db().user.update({ where: { id: user.id }, data });
}
/** A guest answered a real exercise. Called from the server, so it needs no message from the browser. */
export async function tried(headers: Headers) {
  try {
    if (!isBot(headers.get("user-agent") ?? "")) await write(headers, { source: "direct", medium: "", campaign: "" }, { path: "/practice", view: false, tried: true, member: false });
  } catch (e) {
    console.error("Visit was not saved", e instanceof Error ? e.message : e);
  }
}
