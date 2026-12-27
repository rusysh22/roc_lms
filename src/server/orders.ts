import "server-only";
import { extend, hasAccess, periodOf } from "@/lib/billing";
import { db } from "./db";

/**
 * Settles a waiting order. The owner does it by hand. The webhook of another payment gateway can call it too,
 * with `by` set to null, after checking its signature and the amount. Settling twice changes nothing.
 */
export async function settleOrder(id: string, paid: boolean, by: string | null) {
  return db().$transaction(async (tx) => {
    const now = new Date();
    const [order] = await tx.order.updateManyAndReturn({
      where: { id, status: "PENDING" },
      data: { status: paid ? "PAID" : "REJECTED", decidedAt: now, decidedById: by },
    });
    if (!order || !paid) return Boolean(order);
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${order.userId} FOR UPDATE`;
    const user = await tx.user.findUniqueOrThrow({ where: { id: order.userId } });
    await tx.user.update({ where: { id: user.id }, data: { premiumAt: hasAccess(user, now) ? user.premiumAt : now, premiumUntil: extend(user, periodOf(order.period), now), byLicense: false } });
    return true;
  });
}
