import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { PageHead } from "@/components/ui";
import { ninjaOf } from "@/content/ninja";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { levelFor } from "@/lib/progress";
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
  return (
    <div className="wrap">
      <PageHead title={messages[locale].settings.title} />
      <ProfileForm look={ninjaOf(user)} level={level} user={{ id: user.id, name: user.name, email: user.email, board: user.showOnLeaderboard, admin: user.role === "ADMIN", premium: Boolean(user.premiumAt) }} />
    </div>
  );
}
