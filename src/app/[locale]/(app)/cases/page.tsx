import type { Metadata } from "next";
import { CourseGrid } from "@/components/course-grid";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { getCatalog } from "@/server/catalog";
import { snapshot } from "@/server/progress";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.courses.casesTitle };
}
export default async function Page({ params }: Props) {
  const locale = (await params).locale as Locale;
  const user = await getUser();
  return (
    <div className="wrap">
      <PageHead title={messages[locale].courses.casesTitle} />
      <CourseGrid locale={locale} courses={(await getCatalog()).cases} done={user ? (await snapshot(user.id)).done : undefined} />
    </div>
  );
}
