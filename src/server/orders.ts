import "server-only";
import type { Locale } from "@/content/types";
import { Prisma } from "@/generated/prisma/client";
import { extend, hasAccess, periodOf, type Period } from "@/lib/billing";
import { numberIn, type Method } from "@/lib/invoice";
import type { OrderFilters } from "@/lib/order-filters";
import { addDays, jakartaDay } from "@/lib/progress";
import { db, type Tx } from "./db";
import { mailInvoice } from "./invoice";
import { newCode } from "./progress";

type Buyer = { id: string; name: string; email: string };
/** Every order starts here. The invoice number comes from the database, so two buyers never share one. */
export const openOrder = (tx: Tx, user: Buyer, o: { amount: number; period: Period; locale: Locale; by?: string; note?: string }) =>
  tx.order.create({ data: {
    id: `EH${newCode(8)}`, userId: user.id, amount: o.amount, period: o.period, buyerName: user.name, buyerEmail: user.email, locale: o.locale, note: o.note ?? "",
    events: { create: { kind: o.by ? "made" : "created", by: o.by ?? "" } },
  } });

/**
 * Settles a waiting order. The owner does it by hand. The webhook of another payment gateway can call it too,
 * with `by` set to null, after checking its signature and the amount. Settling twice changes nothing.
 */
export async function settleOrder(id: string, paid: boolean, by: string | null, more: { method?: Method; reason?: string; at?: Date; mail?: boolean } = {}) {
  const done = await db().$transaction(async (tx) => {
    const now = new Date();
    const [order] = await tx.order.updateManyAndReturn({
      where: { id, status: "PENDING" },
      data: { status: paid ? "PAID" : "REJECTED", decidedAt: more.at ?? now, decidedById: by, ...(paid ? { method: more.method ?? "" } : { reason: more.reason ?? "" }) },
    });
    if (!order) return false;
    const who = by ? await tx.user.findUnique({ where: { id: by }, select: { name: true } }) : null;
    await tx.orderEvent.create({ data: { orderId: id, kind: paid ? "paid" : "rejected", by: who?.name ?? "", detail: paid ? (more.method ?? "") : (more.reason ?? "") } });
    if (!paid) return true;
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${order.userId} FOR UPDATE`;
    const user = await tx.user.findUniqueOrThrow({ where: { id: order.userId } });
    await tx.user.update({ where: { id: user.id }, data: { premiumAt: hasAccess(user, now) ? user.premiumAt : now, premiumUntil: extend(user, periodOf(order.period), now), byLicense: false } });
    return true;
  });
  if (done && more.mail !== false) mailInvoice(id);
  return done;
}

const starts: Record<Exclude<OrderFilters["range"], "any">, (today: string) => string> = { today: (d) => d, week: (d) => addDays(d, -6), month: (d) => addDays(d, -29), year: (d) => `${d.slice(0, 4)}-01-01` };
export async function listOrders(f: OrderFilters) {
  const number = numberIn(f.q);
  const like = { contains: f.q, mode: "insensitive" as const };
  const where: Prisma.OrderWhereInput = {
    ...(f.q && { OR: [{ id: like }, { buyerName: like }, { buyerEmail: like }, ...(number ? [{ number }] : [])] }),
    ...(f.range !== "any" && { createdAt: { gte: new Date(`${starts[f.range](jakartaDay())}T00:00:00+07:00`) } }),
  };
  const groups = await db().order.groupBy({ by: ["status"], where, _count: { _all: true }, _sum: { amount: true } });
  const of = (s: string) => groups.find((g) => g.status === s);
  const counts = { PENDING: of("PENDING")?._count._all ?? 0, PAID: of("PAID")?._count._all ?? 0, REJECTED: of("REJECTED")?._count._all ?? 0 };
  const all = { ...counts, all: counts.PENDING + counts.PAID + counts.REJECTED };
  const total = all[f.status];
  const pages = Math.max(1, Math.ceil(total / f.size));
  const page = Math.min(f.page, pages);
  const rows = await db().order.findMany({
    where: { ...where, ...(f.status !== "all" && { status: f.status }) }, skip: (page - 1) * f.size, take: f.size,
    orderBy: [f.sort === "amount" ? { amount: f.dir } : f.sort === "buyer" ? { buyerName: f.dir } : { createdAt: f.dir }, { number: f.dir }],
    include: { events: { where: { kind: { in: ["mailed", "unmailed"] } }, orderBy: { at: "desc" }, take: 1 } },
  });
  return { rows, counts: all, sums: { PAID: of("PAID")?._sum.amount ?? 0, PENDING: of("PENDING")?._sum.amount ?? 0 }, total, page, pages };
}
