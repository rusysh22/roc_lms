/** Rules for paid access. Pure, so the server, the CMS, and the tests share them. */
export const periods = ["once", "monthly", "yearly"] as const;
export type Period = (typeof periods)[number];
export const providers = ["manual", "berlanggan", "link"] as const;
export type Provider = (typeof providers)[number];
export type Billing = {
  provider: Provider;
  /** For orders on this site. Berlanggan plans bring their own. */
  period: Period;
  /** Product name in the Berlanggan address. */
  slug: string;
  /** Payment page of any other provider. */
  link: string;
};
export const billingOf = (site: { billing?: Billing }): Billing => site.billing ?? { provider: "manual", period: "once", slug: "", link: "" };
export const periodOf = (v: string): Period => periods.find((p) => p === v) ?? "once";

export type Access = { premiumAt: Date | null; premiumUntil?: Date | null } | null | undefined;
export const hasAccess = (user: Access, now = new Date()) => Boolean(user?.premiumAt && (!user.premiumUntil || user.premiumUntil > now));

/** One month or one year later. 31 January plus a month is the last day of February. */
export function addPeriod(from: Date, period: Exclude<Period, "once">) {
  const d = new Date(from);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + (period === "monthly" ? 1 : 12));
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d;
}
/** End of access after a payment. Paying early adds to the time that is left. */
export function extend(user: NonNullable<Access>, period: Period, now = new Date()): Date | null {
  if (period === "once" || (hasAccess(user, now) && !user.premiumUntil)) return null;
  return addPeriod(hasAccess(user, now) ? user.premiumUntil! : now, period);
}

/** License keys are three groups of four Crockford letters. Accepts them however they were typed. */
export function cleanKey(input: string) {
  const raw = input.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-HJKMNP-TV-Z]{12}$/.test(raw) ? raw.match(/.{4}/g)!.join("-") : null;
}
export const allowed = (status: string) => status === "active" || status === "grace";
/** How long a license opens the site. Late renewals that Berlanggan still accepts get one more day at a time. */
export function licenseUntil(l: { status: string; expiresAt: Date | null; graceDays: number }, now = new Date()): Date | null {
  if (!allowed(l.status)) return now;
  if (!l.expiresAt) return null;
  return new Date(Math.max(l.expiresAt.getTime() + l.graceDays * 86400_000, now.getTime() + 86400_000));
}
