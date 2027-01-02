import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/martian-mono/wdth.css";
import { Feedback } from "@/components/feedback";
import { LocaleProvider } from "@/components/locale";
import { Pulse } from "@/components/pulse";
import { isLocale, locales } from "@/content/types";
import { messages } from "@/i18n/messages";
import { themeBoot } from "@/lib/theme";
import { getCatalog } from "@/server/catalog";
import "../globals.css";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: { default: "ExcelHack Academy", template: "%s | ExcelHack Academy" },
    description: messages[locale].meta,
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b2e1b" };

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const languages = (await getCatalog()).site.languages ?? locales;
  // Old links to a language that is no longer offered lead to the same page in the other one.
  if (!languages.includes(locale)) redirect(`/${languages[0]}${((await headers()).get("x-path") ?? "").replace(/^\/(id|en)(?=[/?]|$)/, "")}`);
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBoot }} /></head>
      <body><LocaleProvider locale={locale} languages={languages}>{children}<Feedback /><Pulse /></LocaleProvider></body>
    </html>
  );
}
