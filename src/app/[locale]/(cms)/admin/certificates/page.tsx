import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Certificates } from "@/components/cms/certificates";
import { Button, PageHead } from "@/components/ui";
import type { Locale } from "@/content/types";
import { cms } from "@/i18n/cms";
import { readCertFilters } from "@/lib/cert-filters";
import { certNo } from "@/lib/certificate";
import { formatShort } from "@/lib/day";
import { getCatalog } from "@/server/catalog";
import { listCertificates } from "@/server/cert-list";
import { certData } from "@/server/certificate";
import { requireAdmin } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  await requireAdmin();
  const c = cms[locale];
  const asked = readCertFilters(await searchParams);
  const [{ rows, page, ...rest }, catalog] = [await listCertificates(asked), await getCatalog()];
  return (
    <div className="wrap pb-10">
      <PageHead title={c.nav.certificates}><Button asChild><Link href={`/${locale}/admin/certificates/setup`}><SlidersHorizontal aria-hidden="true" />{c.certs.setup}</Link></Button></PageHead>
      <Certificates {...rest} filters={{ ...asked, page }} rows={rows.map((r) => { const d = certData(r, catalog); return { code: r.code, no: certNo(r), name: r.name, email: r.user.email, title: d.title[locale], tier: d.tier, issued: formatShort(r.issuedAt, locale), on: !r.revokedAt }; })} />
    </div>
  );
}
