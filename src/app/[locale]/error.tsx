"use client";
import { useLocale } from "@/components/locale";
import { Button } from "@/components/ui";
export default function ErrorPage() {
  const { t } = useLocale();
  return (
    <div className="wrap py-24">
      <h1 className="text-3xl">{t.error.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.error.body}</p>
      <Button className="mt-6" onClick={() => location.reload()}>{t.error.retry}</Button>
    </div>
  );
}
