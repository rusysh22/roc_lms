"use client";
import { Copy, ScrollText } from "lucide-react";
import { useState, useTransition } from "react";
import { claimCertificates } from "@/server/actions";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Party } from "./party";
import { Button } from "./ui";

/** Stays in place once issued, so the celebration outlives the button. For milestones that were reached before the certificate existed. The server checks everything again. */
export function Claim({ done }: { done: boolean }) {
  const { locale, t } = useLocale();
  const [pending, start] = useTransition();
  const [code, setCode] = useState<string | null>(null);
  return (
    <>
      {!done && <Button type="button" variant="light" className="anim-beat mt-4" busy={pending} onClick={() => start(async () => {
        const codes = await claimCertificates().catch(() => null);
        if (codes?.length) setCode(codes.at(-1)!); else toast("error", t.practice.failed);
      })}><ScrollText aria-hidden="true" />{t.cert.claim}</Button>}
      {code && <Party title={t.reward.certificate} next={{ href: `/${locale}/certificate/${code}`, label: t.cert.open }} onClose={() => setCode(null)}><p>{t.cert.claimed}</p></Party>}
    </>
  );
}

export function CopyLink({ url }: { url: string }) {
  const { t } = useLocale();
  return <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(url).then(() => toast("success", t.cert.copied), () => toast("error", t.error.title))}><Copy aria-hidden="true" />{t.cert.copy}</Button>;
}
