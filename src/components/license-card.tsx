"use client";
import { CircleAlert, CircleCheck, ExternalLink, KeyRound, RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { fill } from "@/i18n/messages";
import { allowed } from "@/lib/billing";
import { checkLicense, enterLicense } from "@/server/actions";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Badge, Button } from "./ui";

/** Connects a Berlanggan license. Only the last four letters of a stored key are shown. */
export function LicenseCard({ license, manage }: { license: { end: string; status: string; until: string | null } | null; manage?: string }) {
  const { t } = useLocale();
  const l = t.license;
  const [key, setKey] = useState("");
  const [bad, setBad] = useState("");
  const [saving, save] = useTransition();
  const [asking, ask] = useTransition();
  const on = license && allowed(license.status);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    save(async () => {
      const status = await enterLicense(key).catch(() => "offline");
      if (allowed(status)) {
        setBad("");
        setKey("");
        toast("success", l.done);
      } else {
        setBad(l.errors[status] ?? l.errors.offline);
        toast("error", l.errors[status] ?? l.errors.offline);
      }
    });
  };
  const again = () => ask(async () => {
    const status = await checkLicense().catch(() => "offline");
    toast(allowed(status) ? "success" : "warning", l.status[status] ? fill(l.checked, { status: l.status[status] }) : l.errors[status] ?? l.errors.offline);
  });
  return (
    <section id="license" className="panel mt-5 scroll-mt-24 space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl">{l.title}</h2><p className="mt-1 text-muted-foreground">{l.hint}</p></div>
        {manage && <a href={manage} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center gap-1.5"><ExternalLink aria-hidden="true" className="size-4" />{l.manage}</a>}
      </div>
      {license && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-border-strong p-4">
          <Badge tone={license.status === "active" ? "ok" : license.status === "grace" ? "wait" : "bad"} icon={license.status === "active" ? CircleCheck : CircleAlert}>{l.status[license.status] ?? license.status}</Badge>
          <p className="font-semibold">{fill(l.key, { end: license.end })}</p>
          {on && <p className="text-muted-foreground">{license.until ? fill(t.pricing.until, { date: license.until }) : l.forever}</p>}
          <Button type="button" variant="outline" busy={asking} onClick={again} className="sm:ml-auto"><RefreshCw aria-hidden="true" />{l.again}</Button>
        </div>
      )}
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="block min-w-0 flex-1 basis-64"><span className="mb-1.5 block font-semibold">{l.label}</span><input required value={key} onChange={(e) => { setKey(e.target.value); setBad(""); }} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={l.eg} aria-invalid={Boolean(bad)} aria-describedby="license-bad" className="field mono" /></label>
        <Button busy={saving} className="max-sm:w-full"><KeyRound aria-hidden="true" />{license ? l.replace : l.activate}</Button>
      </form>
      <p id="license-bad" role="alert" className="font-semibold text-danger empty:hidden">{bad}</p>
    </section>
  );
}
