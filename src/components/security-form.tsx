"use client";
import { createAuthClient } from "better-auth/react";
import { Check, Laptop, LogOut, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ask, toast } from "./feedback";
import { useLocale } from "./locale";
import { Badge, Button } from "./ui";

const client = createAuthClient();
export type Device = { key: string; name: string; seen: string; here: boolean };

export function SecurityForm({ devices, password }: { devices: Device[]; password: boolean }) {
  const { t } = useLocale();
  const s = t.settings;
  const router = useRouter();
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const [saving, save] = useTransition();
  const [leaving, leave] = useTransition();
  return (
    <section className="panel space-y-5 p-5 sm:p-6">
      <h2 className="text-xl">{s.security}</h2>
      {password ? (
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          save(async () => {
            const { error } = await client.changePassword({ currentPassword: now, newPassword: next, revokeOtherSessions: true }).catch(() => ({ error: { code: "OTHER", status: 0 } }));
            if (error) return toast("error", error.status === 429 ? t.auth.errors.RATE : error.code === "INVALID_PASSWORD" ? s.wrongPassword : t.auth.errors.OTHER);
            setNow(""); setNext("");
            toast("success", s.passwordSaved);
            router.refresh();
          });
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="mb-1.5 block font-semibold">{s.oldPassword}</span><input type="password" required maxLength={128} autoComplete="current-password" value={now} placeholder={t.auth.eg.password} onChange={(e) => setNow(e.target.value)} className="field" /></label>
            <label className="block"><span className="mb-1.5 block font-semibold">{s.newPassword}</span><input type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={next} placeholder={t.auth.eg.newPassword} onChange={(e) => setNext(e.target.value)} className="field" /><span className="mt-1 block text-sm text-muted-foreground">{t.auth.passwordHint}</span></label>
          </div>
          <Button variant="outline" busy={saving}>{s.changePassword}</Button>
        </form>
      ) : <p className="text-muted-foreground">{s.googlePassword}</p>}
      <div className="border-t pt-5">
        <h3 className="font-bold">{s.devices}</h3>
        <ul className="mt-2 divide-y">
          {devices.map((d) => { const Icon = /iPhone|iPad|Android/.test(d.name) ? Smartphone : Laptop; return <li key={d.key} className="flex items-center gap-3 py-3"><Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1"><span className="block font-semibold">{d.name}</span><span className="block text-sm text-muted-foreground">{d.seen}</span></span>{d.here && <Badge tone="ok" icon={Check}>{s.thisDevice}</Badge>}</li>; })}
        </ul>
        {devices.length > 1 && <Button type="button" variant="danger" busy={leaving} className="mt-3" onClick={async () => {
          if (!(await ask({ title: s.leaveAsk, body: s.leaveBody, yes: s.leave, danger: true }))) return;
          leave(async () => {
            const { error } = await client.revokeOtherSessions().catch(() => ({ error: true }));
            toast(error ? "error" : "success", error ? t.auth.errors.OTHER : s.left);
            router.refresh();
          });
        }}><LogOut aria-hidden="true" />{s.leave}</Button>}
      </div>
    </section>
  );
}
