import { SiteForm } from "@/components/cms/site-form";
import type { Runs } from "@/components/cms/season-form";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { looks, nextRun } from "@/content/seasons";
import { jakartaDay } from "@/lib/progress";
import { getCatalog } from "@/server/catalog";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const today = jakartaDay();
  const runs = Object.fromEntries(looks.map((l) => [l, nextRun(l, today)])) as Runs;
  const hookup = { url: new URL("/api/webhooks/berlanggan", process.env.BETTER_AUTH_URL ?? "http://localhost:3400").href, secret: Boolean(process.env.BERLANGGAN_WEBHOOK_SECRET), sign: Boolean(process.env.BERLANGGAN_PUBLIC_KEY) };
  return <div className="wrap max-w-4xl"><PageHead title={cms[locale].nav.settings} /><SiteForm site={(await getCatalog()).site} hookup={hookup} today={today} runs={runs} /></div>;
}
