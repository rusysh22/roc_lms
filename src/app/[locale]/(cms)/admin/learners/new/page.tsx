import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { LearnerForm } from "@/components/cms/learner-form";
import { PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { jakartaDay } from "@/lib/progress";
import { mailReady } from "@/server/mail";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  return (
    <div className="wrap pt-6">
      <Link href={`/${locale}/admin/learners`} className="link inline-flex min-h-11 items-center gap-2"><ArrowLeft aria-hidden="true" className="size-4.5" />{c.insight.back}</Link>
      <div className="-mt-6"><PageHead title={c.learners.add} /></div>
      <LearnerForm today={jakartaDay()} mail={mailReady()} />
    </div>
  );
}
