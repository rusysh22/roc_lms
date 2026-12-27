import { z } from "zod";

/** The learners list lives in the address, so a filtered view can be bookmarked and survives a reload. */
export const statuses = ["all", "paid", "free", "waiting", "owner"] as const;
export const activities = ["any", "week", "idle", "never"] as const;
export const sorts = ["joined", "active", "points", "name"] as const;
export const sizes = [25, 50, 100] as const;

const shape = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(statuses).catch("all"),
  activity: z.enum(activities).catch("any"),
  sort: z.enum(sorts).catch("joined"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(1e6).catch(1),
  size: z.coerce.number().pipe(z.literal(sizes)).catch(25),
});
export type LearnerFilters = z.infer<typeof shape>;
export type LearnerStatus = LearnerFilters["status"];
export const readFilters = (input: unknown): LearnerFilters => shape.parse(input ?? {});
const initial = readFilters({});

/** Only what differs from the starting view ends up in the address. */
export function filterQuery(f: LearnerFilters) {
  const pairs = Object.entries(f).filter(([k, v]) => v !== initial[k as keyof LearnerFilters]).map(([k, v]) => [k, String(v)]);
  return pairs.length ? `?${new URLSearchParams(pairs)}` : "";
}
/** Names start at A, everything else starts at the highest or newest. */
export const nextSort = (f: LearnerFilters, sort: LearnerFilters["sort"]): Pick<LearnerFilters, "sort" | "dir" | "page"> =>
  ({ sort, dir: f.sort === sort ? (f.dir === "asc" ? "desc" : "asc") : sort === "name" ? "asc" : "desc", page: 1 });
