import { AppShell } from "@/components/shell";
import type { Locale } from "@/content/types";
import { requireAdmin } from "@/server/user";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  // Pages and actions check again, this keeps the menu away from everyone else.
  await requireAdmin();
  return <AppShell area="cms" locale={(await params).locale as Locale}>{children}</AppShell>;
}
