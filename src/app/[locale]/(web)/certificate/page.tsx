import { QrCode } from "lucide-react";
import type { Metadata } from "next";
import { CertCheck } from "@/components/cert-check";
import { Seal } from "@/components/certificate";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = messages[(await params).locale as Locale]?.check;
  return { title: t?.title, description: t?.lead };
}
export default async function Page({ params }: Props) {
  const t = messages[(await params).locale as Locale].check;
  return (
    <div className="wrap max-w-3xl py-8 sm:py-14">
      <section className="vault rounded-lg p-6 sm:p-10">
        <Seal tier="emerald" className="size-16" />
        <h1 className="mt-4 text-3xl leading-tight sm:text-5xl">{t.title}</h1>
        <p className="vault-soft mt-3 max-w-lg text-lg">{t.lead}</p>
        <CertCheck />
        <p className="vault-row vault-soft mt-8 flex items-center gap-3.5 border-t pt-5 font-medium"><QrCode aria-hidden="true" className="vault-gold size-7 shrink-0" />{t.scan}</p>
      </section>
    </div>
  );
}
