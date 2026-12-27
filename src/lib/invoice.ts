import type { Seller, SiteData } from "@/content/types";
import { jakartaDay } from "./progress";

export const methods = ["transfer", "qris", "ewallet", "va", "card", "cash", "link", "gift"] as const;
export type Method = (typeof methods)[number];
export const isMethod = (v: string): v is Method => (methods as readonly string[]).includes(v);
/** What can happen to an order. `made` means the owner wrote it by hand, `unmailed` that an email could not leave. */
export const eventKinds = ["created", "made", "mailed", "unmailed", "paid", "rejected"] as const;
export type EventKind = (typeof eventKinds)[number];

/** INV/2026/12/00042. The month follows Jakarta, the last part never repeats. */
export const invoiceNo = (o: { number: number; createdAt: Date }) => `INV/${jakartaDay(o.createdAt).slice(0, 7).replace("-", "/")}/${String(o.number).padStart(5, "0")}`;
export const invoiceFile = (o: { number: number; createdAt: Date }) => `${invoiceNo(o).replaceAll("/", "-")}.pdf`;
/** Finds the running number in what someone typed: the whole number of the invoice, or its last part. */
export function numberIn(q: string) {
  const m = /^(?:inv[/-]\d{4}[/-]\d{2}[/-])?0*(\d{1,9})$/i.exec(q.trim());
  return m ? Number(m[1]) : null;
}
export const sellerOf = (site: Pick<SiteData, "seller">): Seller => ({ address: "", email: "", tax: "", ...site.seller, name: site.seller?.name || "ExcelHack Academy" });
