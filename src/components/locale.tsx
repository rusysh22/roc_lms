"use client";
import { createContext, use } from "react";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

const Context = createContext<Locale>("id");
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Context value={locale}>{children}</Context>;
}
export function useLocale() {
  const locale = use(Context);
  return { locale, t: messages[locale] };
}
