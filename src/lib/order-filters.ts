import { z } from "zod";

/** The order list lives in the address, like the list of learners. */
export const orderStatuses = ["all", "PENDING", "PAID", "REJECTED"] as const;
export const orderRanges = ["any", "today", "week", "month", "year"] as const;
export const orderSorts = ["created", "amount", "buyer"] as const;
export const orderSizes = [10, 25, 50] as const;
const shape = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(orderStatuses).catch("all"),
  range: z.enum(orderRanges).catch("any"),
  sort: z.enum(orderSorts).catch("created"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(1e6).catch(1),
  size: z.coerce.number().pipe(z.literal(orderSizes)).catch(10),
});
export type OrderFilters = z.infer<typeof shape>;
export const readOrderFilters = (input: unknown): OrderFilters => shape.parse(input ?? {});
const initial = readOrderFilters({});
export function orderQuery(f: OrderFilters) {
  const pairs = Object.entries(f).filter(([k, v]) => v !== initial[k as keyof OrderFilters]).map(([k, v]) => [k, String(v)]);
  return pairs.length ? `?${new URLSearchParams(pairs)}` : "";
}
export const nextOrderSort = (f: OrderFilters, sort: OrderFilters["sort"]): Pick<OrderFilters, "sort" | "dir" | "page"> =>
  ({ sort, dir: f.sort === sort ? (f.dir === "asc" ? "desc" : "asc") : sort === "buyer" ? "asc" : "desc", page: 1 });
