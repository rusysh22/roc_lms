import { WebShell } from "@/components/shell";
import type { Locale } from "@/content/types";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  return <WebShell locale={(await params).locale as Locale}>{children}</WebShell>;
}
