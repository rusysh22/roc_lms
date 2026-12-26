import { BadgeCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { formatDay, Logo, Mark } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { getCatalog } from "@/server/catalog";
import { db } from "@/server/db";

export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale: l, code } = await params;
  const locale = l as Locale;
  const cert = await db().certificate.findUnique({ where: { code } });
  if (!cert) notFound();
  const t = messages[locale].cert;
  return (
    <div className="wrap max-w-4xl py-8">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-4"><p className="flex items-center gap-2 font-semibold text-primary-text"><BadgeCheck aria-hidden="true" className="size-5 shrink-0" />{t.valid}</p><PrintButton label={t.print} /></div>
      {/* Always light, so screen and paper match. */}
      <article className="relative overflow-hidden rounded-lg border border-[#bcc7bd] bg-white p-7 text-[#0d1410] [print-color-adjust:exact] sm:p-14">
        <Mark className="absolute -right-16 -bottom-20 h-96 text-[#107c41] opacity-[0.06]" />
        <span className="text-[#107c41]"><Logo /></span>
        <h1 className="mt-12 text-2xl text-[#107c41]">{t.title}</h1>
        <p className="mt-6 text-[#526058]">{t.given}</p>
        <p className="mt-1 text-4xl leading-tight font-bold tracking-tight break-words sm:text-6xl">{cert.name}</p>
        <p className="mt-5 max-w-md text-[#526058]">{t.for}</p>
        <p className="mt-1 text-2xl font-bold">{(await getCatalog()).anyCourse(cert.courseSlug)?.title[locale] ?? cert.courseSlug}</p>
        <dl className="mt-12 flex flex-wrap gap-x-12 gap-y-4 border-t border-[#dde3dc] pt-5">
          <div><dt className="text-sm text-[#526058]">{t.date}</dt><dd className="font-semibold">{formatDay(cert.issuedAt, locale)}</dd></div>
          <div><dt className="text-sm text-[#526058]">{t.code}</dt><dd className="mono font-semibold">{cert.code}</dd></div>
        </dl>
      </article>
    </div>
  );
}
