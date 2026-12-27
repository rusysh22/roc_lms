import type { Metadata } from "next";
import { AboutForm } from "@/components/about-form";
import { ProfileForm } from "@/components/profile-form";
import { LicenseCard } from "@/components/license-card";
import { PageHead } from "@/components/ui";
import { aboutOf } from "@/content/about";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { billingOf, hasAccess } from "@/lib/billing";
import { formatDay } from "@/lib/day";
import { levelFor } from "@/lib/progress";
import { productPage } from "@/server/berlanggan";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { requireUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.settings.title };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await requireUser(locale, "/settings");
  const { level } = levelFor((await snapshot(user.id)).points);
  const license = user.license;
  const end = license && user.byLicense ? license.expiresAt : user.premiumUntil;
  const billing = billingOf((await getCatalog()).site);
  return (
    <div className="wrap">
      <PageHead title={messages[locale].settings.title} />
      <ProfileForm look={ninjaOf(user)} level={level} user={{ id: user.id, name: user.name, email: user.email, board: user.showOnLeaderboard, festive: user.festive !== false, admin: user.role === "ADMIN", premium: hasAccess(user), until: hasAccess(user) && end ? formatDay(end, locale) : undefined }} />
      <AboutForm about={aboutOf(user.about)} />
      {(license || billing.provider === "berlanggan") && <LicenseCard manage={billing.slug ? productPage(billing.slug) : undefined} license={license && { end: license.key.slice(-4), status: license.status, until: license.expiresAt && formatDay(license.expiresAt, locale) }} />}
    </div>
  );
}
