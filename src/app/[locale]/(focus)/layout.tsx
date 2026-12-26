import { AppShell } from "@/components/shell";
import type { Locale } from "@/content/types";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  return <AppShell focus locale={(await params).locale as Locale}>{children}</AppShell>;
}
