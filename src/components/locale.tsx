"use client";
import { createContext, use, useMemo } from "react";
import { locales, type Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

const Context = createContext<{ locale: Locale; languages: readonly Locale[] }>({ locale: "id", languages: locales });
/** `languages` are the ones the owner offers. */
export function LocaleProvider({ locale, languages, children }: { locale: Locale; languages: readonly Locale[]; children: React.ReactNode }) {
  return <Context value={useMemo(() => ({ locale, languages }), [locale, languages])}>{children}</Context>;
}
export function useLocale() {
  const { locale, languages } = use(Context);
  return { locale, languages, t: messages[locale] };
}
