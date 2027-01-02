import { z } from "zod";

/** Signs that someone may buy soon. Together they are 100, and the studio shows which ones counted. */
export const signals = { waiting: 35, pricing: 25, active: 20, solved: 10, lapsed: 10 } as const;
export type Signal = keyof typeof signals;
export const signalKeys = Object.keys(signals) as Signal[];
export const HOT = 50, WARM = 20;
export type Heat = "hot" | "warm" | "cool";
export const heatOf = (score: number): Heat => (score >= HOT ? "hot" : score >= WARM ? "warm" : "cool");
export const scoreOf = (on: Partial<Record<Signal, boolean>>) => signalKeys.reduce((n, k) => n + (on[k] ? signals[k] : 0), 0);

export const leadStages = ["new", "contacted", "interested", "closed"] as const;
export type LeadStage = (typeof leadStages)[number];

export const leadHeats = ["all", "hot", "warm", "cool"] as const;
export const leadSorts = ["score", "joined", "last"] as const;
export const leadSizes = [10, 25, 50] as const;
const shape = z.object({
  q: z.string().trim().max(100).catch(""),
  heat: z.enum(leadHeats).catch("all"),
  stage: z.enum(["all", ...leadStages]).catch("all"),
  source: z.string().regex(/^[a-z0-9.-]{1,60}$/).catch("all"),
  contact: z.enum(["any", "yes"]).catch("any"),
  sort: z.enum(leadSorts).catch("score"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(1e6).catch(1),
  size: z.coerce.number().pipe(z.literal(leadSizes)).catch(10),
});
export type LeadFilters = z.infer<typeof shape>;
export const readLeadFilters = (input: unknown): LeadFilters => shape.parse(input ?? {});
const initial = readLeadFilters({});
/** The list lives in the address, like the other tables. */
export function leadQuery(f: LeadFilters) {
  const pairs = Object.entries(f).filter(([k, v]) => v !== initial[k as keyof LeadFilters]).map(([k, v]) => [k, String(v)]);
  return pairs.length ? `?${new URLSearchParams(pairs)}` : "";
}
export const nextLeadSort = (f: LeadFilters, sort: LeadFilters["sort"]): Pick<LeadFilters, "sort" | "dir" | "page"> => ({ sort, dir: f.sort === sort && f.dir === "desc" ? "asc" : "desc", page: 1 });
