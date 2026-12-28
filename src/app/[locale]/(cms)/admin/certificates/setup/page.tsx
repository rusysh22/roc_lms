import { CertSetup } from "@/components/cms/cert-setup";
import { CertificateArt } from "@/components/certificate";
import { Crumb } from "@/components/crumb";
import { PageHead } from "@/components/ui";
import { programKey, type CertMetric } from "@/content/certificates";
import { lessonsOf, type Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { messages } from "@/i18n/messages";
import { getCatalog } from "@/server/catalog";
import { certSheet } from "@/server/certificate";
import { dataOfCourse } from "@/server/cert-data";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const catalog = await getCatalog();
  const held = await db().certificate.groupBy({ by: ["courseSlug"], where: { courseSlug: { startsWith: programKey("") }, revokedAt: null }, _count: { _all: true } });
  const most: Record<CertMetric, number> = { courses: catalog.courses.length, studies: catalog.cases.length, solved: catalog.solvable, lessons: catalog.all.reduce((n, x) => n + lessonsOf(x).length, 0) };
  // Drawn on the server with the saved settings, one sample for every look.
  const p = catalog.programs[0];
  const base = catalog.courses[0] ?? catalog.all[0];
  const data = p ? { kind: "program" as const, tier: p.tier, title: p.title, about: p.about, skills: [], lessons: most.lessons, practices: most.solved, minutes: 1200, signer: catalog.signer } : base && dataOfCourse(base, catalog.signer);
  const sheet = data && (await certSheet({ code: "ABCDE23456", number: 42, name: messages[locale].cert.example, courseSlug: "", data: data as never, issuedAt: new Date() }, locale));
  return (
    <div className="wrap max-w-4xl pt-6">
      <Crumb href={`/${locale}/admin/certificates`} label={c.certs.back} />
      <div className="[&>header]:pt-0"><PageHead title={c.certs.setup} /></div>
      <CertSetup programs={catalog.programs} signer={catalog.signer} most={most} holders={Object.fromEntries(held.map((h) => [h.courseSlug.slice(programKey("").length), h._count._all]))}
        courses={catalog.all.map((x) => ({ value: x.slug, label: x.title[locale], group: x.kind === "case" ? c.nav.cases : c.nav.courses }))}
        sample={sheet && <div className="cert-sheet"><CertificateArt shapes={sheet.shapes} label={sheet.label} stamp={messages[locale].cert.sample} /></div>} />
    </div>
  );
}
