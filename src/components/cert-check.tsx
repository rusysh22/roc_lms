"use client";
import { CircleX, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { isCertNo } from "@/lib/certificate";
import { findCertificate } from "@/server/actions";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Button } from "./ui";

/** A code opens the certificate at once. A number also asks for the name. */
export function CertCheck() {
  const { locale, t } = useLocale();
  const k = t.check;
  const router = useRouter();
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [none, setNone] = useState(false);
  const [pending, start] = useTransition();
  const number = isCertNo(text);
  const field = "field border-white/40 bg-white text-[#0d1410] placeholder:text-[#5b655f]";
  return (
    <form className="mt-7 max-w-xl space-y-4" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        try {
          const code = await findCertificate(text, name);
          setNone(!code);
          if (code) router.push(`/${locale}/certificate/${code}`);
        } catch { toast("error", t.error.title); }
      });
    }}>
      <label className="block"><span className="mb-1.5 block font-semibold">{k.field}</span><input required maxLength={300} autoComplete="off" spellCheck={false} className={field} value={text} placeholder={k.eg} onChange={(e) => { setText(e.target.value); setNone(false); }} /><span className="vault-soft mt-1 block text-sm">{k.fieldHint}</span></label>
      {number && <label className="anim-rise block"><span className="mb-1.5 block font-semibold">{k.name}</span><input required maxLength={120} autoComplete="off" className={field} value={name} placeholder={k.nameEg} onChange={(e) => { setName(e.target.value); setNone(false); }} /><span className="vault-soft mt-1 block text-sm">{k.nameHint}</span></label>}
      <Button size="lg" variant="light" busy={pending} className="max-sm:w-full"><Search aria-hidden="true" />{k.button}</Button>
      <p role="status" className="font-semibold">{none && <span className="anim-rise flex items-center gap-2.5"><CircleX aria-hidden="true" className="size-5 shrink-0 text-[#ff8f7d]" />{k.none}</span>}</p>
    </form>
  );
}
