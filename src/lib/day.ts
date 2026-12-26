import type { Locale } from "@/content/types";

export const formatDay = (date: Date, locale: Locale) =>
  date.toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
