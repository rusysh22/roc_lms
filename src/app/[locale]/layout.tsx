import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/martian-mono/wdth.css";
import { Feedback } from "@/components/feedback";
import { LocaleProvider } from "@/components/locale";
import { isLocale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { themeBoot } from "@/lib/theme";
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
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBoot }} /></head>
      <body><LocaleProvider locale={locale}>{children}<Feedback /></LocaleProvider></body>
    </html>
  );
}
