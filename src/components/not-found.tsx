"use client";
import Link from "next/link";
import { useLocale } from "@/components/locale";
import { Button } from "@/components/ui";
export default function NotFound() {
  const { locale, t } = useLocale();
  return (
    <div className="wrap py-24">
      <p className="mono text-4xl font-bold text-danger">#REF!</p>
      <h1 className="mt-4 text-3xl">{t.notFound.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.notFound.body}</p>
      <Button asChild className="mt-6"><Link href={`/${locale}`}>{t.notFound.home}</Link></Button>
    </div>
  );
}
