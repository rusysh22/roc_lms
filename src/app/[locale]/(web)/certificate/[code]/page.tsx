import { ArrowRight, BadgeCheck, CircleX, FileDown, ShieldCheck, SquareArrowOutUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CertificateArt, Seal } from "@/components/certificate";
import { CopyLink } from "@/components/claim";
import { Button, formatDay } from "@/components/ui";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { jakartaDay } from "@/lib/progress";
import { certSheet, mayDownload } from "@/server/certificate";
import { db } from "@/server/db";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string; code: string }> };
const find = (code: string) => db().certificate.findUnique({ where: { code } });
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, code } = await params;
  const cert = await find(code);
  return { robots: { index: false }, title: cert ? (await certSheet(cert, locale as Locale)).title : undefined };
}

export default async function Page({ params }: Props) {
  const { locale: l, code } = await params;
  const locale = l as Locale;
  const [cert, user] = await Promise.all([find(code), getUser()]);
  if (!cert) notFound();
  const t = messages[locale].cert;
  const v = await certSheet(cert, locale);
  const gone = Boolean(cert.revokedAt);
  const [year, month] = jakartaDay(cert.issuedAt).split("-").map(Number);
  // LinkedIn opens its own form with these values already filled in.
  const linkedin = `https://www.linkedin.com/profile/add?${new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: v.title, organizationName: "ExcelHack Academy", issueYear: String(year), issueMonth: String(month), certUrl: v.url, certId: v.no })}`;
  const facts: [string, React.ReactNode][] = [[t.holder, cert.name], [t.number, v.no], [t.date, formatDay(cert.issuedAt, locale)], [t.by, "ExcelHack Academy"], [t.code, <span key="c" className="mono">{cert.code}</span>], ...(v.facts ? [[t.scope, v.facts] as [string, string]] : [])];
  return (
    <div className="wrap max-w-5xl py-8 print:max-w-none print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className={`flex items-center gap-2.5 text-lg font-bold ${gone ? "text-danger" : "text-on-text"}`}>{gone ? <CircleX aria-hidden="true" className="size-6 shrink-0" /> : <BadgeCheck aria-hidden="true" className="size-6 shrink-0" />}{gone ? t.revoked : t.valid}</p>
        {!gone && (
          <div className="flex flex-wrap gap-2">
            {mayDownload(user, cert) && <Button asChild><a href={`/api/certificates/${code}?locale=${locale}`} download><FileDown aria-hidden="true" />{t.download}</a></Button>}
            <CopyLink url={v.url} />
            {user?.id === cert.userId && <Button asChild variant="outline"><a href={linkedin} target="_blank" rel="noopener"><SquareArrowOutUpRight aria-hidden="true" />{t.linkedin}</a></Button>}
          </div>
        )}
      </div>
      <div className="cert-sheet" data-dim={gone ? "" : undefined}><CertificateArt shapes={v.shapes} label={v.label} trace={v.trace} /></div>
      <section className="no-print panel mt-8 p-5 sm:p-7">
        <div className="flex items-center gap-4"><Seal tier={v.data.tier} /><div><h1 className="text-2xl leading-tight">{v.title}</h1><p className="flex items-center gap-1.5 font-medium text-muted-foreground"><ShieldCheck aria-hidden="true" className="size-4.5" />{t.proof}</p></div></div>
        <div className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-2">
          <dl className="divide-y border-y">{facts.map(([name, value]) => <div key={name} className="flex flex-wrap justify-between gap-x-4 py-2.5"><dt className="text-muted-foreground">{name}</dt><dd className="font-semibold break-words">{value}</dd></div>)}</dl>
          {v.data.skills.length > 0 && <div><h2 className="text-lg">{t.covers}</h2><ul className="mt-2 max-h-64 space-y-2 overflow-y-auto font-medium">{v.data.skills.map((x) => <li key={x.id} className="flex gap-2.5"><BadgeCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-on-text" />{x[locale]}</li>)}</ul></div>}
        </div>
        <p className="mt-5 text-sm text-muted-foreground">{t.disclaimer}</p>
        <Link href={`/${locale}/certificate`} className="link mt-2 inline-flex min-h-11 items-center gap-1.5">{messages[locale].check.another}<ArrowRight aria-hidden="true" className="size-4" /></Link>
      </section>
    </div>
  );
}
