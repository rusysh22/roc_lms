import type { Locale } from "@/content/types";

export const formatDay = (date: Date, locale: Locale) =>
  date.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
export const formatShort = (date: Date, locale: Locale) =>
  date.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
export const formatTime = (date: Date, locale: Locale) =>
  date.toLocaleString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
