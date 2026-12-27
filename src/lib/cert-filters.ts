import { z } from "zod";

/** The list of certificates lives in the address, like the orders. */
export const certTypes = ["all", "course", "program"] as const;
export const certSorts = ["issued", "holder"] as const;
export const certSizes = [10, 25, 50] as const;
const shape = z.object({
  q: z.string().trim().max(100).catch(""),
  type: z.enum(certTypes).catch("all"),
  sort: z.enum(certSorts).catch("issued"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(1e6).catch(1),
  size: z.coerce.number().pipe(z.literal(certSizes)).catch(10),
});
export type CertFilters = z.infer<typeof shape>;
export const readCertFilters = (input: unknown): CertFilters => shape.parse(input ?? {});
const initial = readCertFilters({});
export function certQuery(f: CertFilters) {
  const pairs = Object.entries(f).filter(([k, v]) => v !== initial[k as keyof CertFilters]).map(([k, v]) => [k, String(v)]);
  return pairs.length ? `?${new URLSearchParams(pairs)}` : "";
}
export const nextCertSort = (f: CertFilters, sort: CertFilters["sort"]): Pick<CertFilters, "sort" | "dir" | "page"> =>
  ({ sort, dir: f.sort === sort ? (f.dir === "asc" ? "desc" : "asc") : sort === "holder" ? "asc" : "desc", page: 1 });
