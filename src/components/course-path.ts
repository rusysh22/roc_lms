import type { Course, Locale } from "@/content/types";
export const coursePath = (locale: Locale, c: Pick<Course, "kind" | "slug">) => `/${locale}/${c.kind === "case" ? "cases" : "courses"}/${c.slug}`;
