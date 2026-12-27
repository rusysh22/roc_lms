import type { Locale } from "@/content/types";

export const formatDay = (date: Date, locale: Locale) =>
  date.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
export const formatShort = (date: Date, locale: Locale) =>
  date.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
export const formatTime = (date: Date, locale: Locale) =>
  date.toLocaleString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
export const part = (iso: string, locale: Locale, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString(locale === "id" ? "id-ID" : "en-GB", { ...o, timeZone: "Asia/Jakarta" });
/** The clock and the day of a session, in Jakarta time. */
export const clock = (iso: string, locale: Locale) => part(iso, locale, { hour: "2-digit", minute: "2-digit" });
export const when = (iso: string, locale: Locale) => part(iso, locale, { weekday: "long", day: "numeric", month: "long" });
