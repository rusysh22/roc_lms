import "server-only";
import { allowed, hasAccess, licenseUntil } from "@/lib/billing";
import { activate, deactivate, validate, type Answer } from "./berlanggan";
import { db, type Tx } from "./db";

/** Statuses that say something about the license itself. Anything else, such as rate_limited, changes nothing. */
const verdicts = ["active", "grace", "expired", "suspended", "revoked", "invalid"];

/** Writes the answer and opens or closes access with it. Access that the owner gave is never shortened. */
async function store(tx: Tx, userId: string, key: string, a: Answer) {
  const now = new Date();
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  const data = { key, status: a.status, graceDays: a.graceDays, checkedAt: now, ...(a.token && { token: a.token }), ...((allowed(a.status) || a.expiresAt) && { expiresAt: a.expiresAt }) };
  await tx.license.upsert({ where: { userId }, create: { userId, token: "", ...data }, update: data });
  const until = licenseUntil(a, now);
  if (allowed(a.status)) {
    const own = hasAccess(user, now) && !user.byLicense;
    if (own && (!user.premiumUntil || (until && user.premiumUntil >= until))) return;
    await tx.user.update({ where: { id: userId }, data: { premiumAt: hasAccess(user, now) ? user.premiumAt : now, premiumUntil: until, byLicense: true } });
  } else if (user.byLicense && hasAccess(user, now)) await tx.user.update({ where: { id: userId }, data: { premiumUntil: now } });
}

/** Connects a key to an account. Returns the status, or null when Berlanggan gave no answer. */
export async function connect(userId: string, key: string) {
  const old = await db().license.findUnique({ where: { userId } });
  const a = await activate(userId, key);
  if (!a || !allowed(a.status)) return a?.status ?? null;
  await db().$transaction((tx) => store(tx, userId, key, a));
  // Frees the seat of the key that was replaced. Nothing depends on the outcome.
  if (old && old.key !== key) await deactivate(userId, old.key);
  return a.status;
}

/** Asks Berlanggan about a stored license. False when there was no answer, so nothing changed. */
export async function recheck(license: { userId: string; key: string; token: string }) {
  const a = await validate(license.userId, license.key, license.token);
  if (!a || !verdicts.includes(a.status)) return false;
  await db().$transaction(async (tx) => {
    // The learner may have entered another key while we were asking.
    const current = await tx.license.findUnique({ where: { userId: license.userId } });
    if (current?.key === license.key) await store(tx, license.userId, license.key, a);
  });
  return true;
}

/** Once a day while it works, every half hour while it does not. */
export const due = (l: { status: string; checkedAt: Date }, now = Date.now()) => now - l.checkedAt.getTime() > (allowed(l.status) ? 24 : 0.5) * 3600_000;
export async function recheckLater(license: { userId: string; key: string; token: string; checkedAt: Date }) {
  // Only one of several open pages asks.
  const { count } = await db().license.updateMany({ where: { userId: license.userId, checkedAt: license.checkedAt }, data: { checkedAt: new Date() } });
  if (count) await recheck(license);
}

/** A webhook is only a hint: every event ends in a question to Berlanggan. Repeats and wrong order are harmless. */
export async function hear(event: { license_key: string; customer_email: string; event: string }) {
  const known = await db().license.findMany({ where: { key: event.license_key } });
  if (known.length) return (await Promise.all(known.map(recheck))).every(Boolean);
  if (event.event === "license.suspended") return true;
  // Only a confirmed address proves that the buyer and the learner are the same person.
  const user = await db().user.findFirst({ where: { email: { equals: event.customer_email, mode: "insensitive" }, emailVerified: true }, include: { license: true } });
  if (!user || (user.license && allowed(user.license.status))) return true;
  const status = await connect(user.id, event.license_key);
  return status !== null && status !== "rate_limited";
}
