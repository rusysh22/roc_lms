"use client";
import { createAuthClient } from "better-auth/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "./feedback";
import { useLocale } from "./locale";
import { Button } from "./ui";

const client = createAuthClient();
type Failure = { code?: string; status?: number } | null;

function useSubmit() {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  async function run(call: () => Promise<{ error: Failure }>, done: () => void) {
    setBusy(true);
    const { error: e } = await call().catch(() => ({ error: {} as Failure }));
    if (!e) return done();
    toast("error", t.auth.errors[e.status === 429 ? "RATE" : (e.code ?? "OTHER")] ?? t.auth.errors.OTHER);
    setBusy(false);
  }
  return { busy, setBusy, run };
}
function Field({ label, hint, ...props }: React.ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      <input className="field" required {...props} />
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}
const value = (form: HTMLFormElement, key: string) => String(new FormData(form).get(key) ?? "");

export function AuthForm({ mode, google, next, failed }: { mode: "signIn" | "signUp"; google: boolean; next: string | null; failed: boolean }) {
  const { locale, t } = useLocale();
  const a = t.auth;
  const up = mode === "signUp";
  const { busy, setBusy, run } = useSubmit();
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (failed) toast("error", a.errors.OTHER);
  }, [failed, a]);
  // New people choose a course first, everyone else goes Home.
  const target = next ?? `/${locale}/${up ? "welcome" : "dashboard"}`;
  const go = () => location.assign(target);
  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const [email, password] = [value(f, "email"), value(f, "password")];
    if (!up) return run(() => client.signIn.email({ email, password }), go);
    let session = false;
    return run(async () => {
      const r = await client.signUp.email({ name: value(f, "name").trim(), email, password, callbackURL: target });
      session = Boolean(r.data?.token);
      return r;
    }, () => (session ? go() : setSent(true)));
  }
  if (sent) return <p className="text-lg">{a.verify}</p>;
  return (
    <div className="w-full">
      <h1 className="text-3xl">{up ? a.signUpTitle : a.signInTitle}</h1>
      {google && (
        <>
          <Button variant="outline" size="lg" className="mt-7 w-full" disabled={busy} onClick={() => run(() => client.signIn.social({ provider: "google", callbackURL: target, errorCallbackURL: `/${locale}/sign-in` }), () => setBusy(true))}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.800 1.200 7.900 3.100l5.700-5.700A20 20 0 1 0 43.600 20.500z" /><path fill="#FF3D00" d="m6.300 14.700 6.600 4.800A12 12 0 0 1 24 12c3 0 5.800 1.200 7.900 3.100l5.700-5.700A20 20 0 0 0 6.300 14.700z" /><path fill="#4CAF50" d="M24 44c5.200 0 9.900-2 13.400-5.200l-6.200-5.200A12 12 0 0 1 12.700 28l-6.500 5A20 20 0 0 0 24 44z" /><path fill="#1976D2" d="M43.600 20.500H42V20H24v8h11.300a12 12 0 0 1-4.100 5.600l6.200 5.200C37 39.200 44 34 44 24c0-1.300-.100-2.600-.400-3.500z" /></svg>
            {a.google}
          </Button>
          <p className="my-5 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{a.or}</p>
        </>
      )}
      <form onSubmit={submit} className={google ? "space-y-4" : "mt-7 space-y-4"}>
        {up && <Field label={a.name} name="name" placeholder={a.eg.name} autoComplete="name" minLength={2} maxLength={60} />}
        <Field label={a.email} placeholder={a.eg.email} name="email" type="email" autoComplete="email" />
        <Field label={a.password} placeholder={up ? a.eg.newPassword : a.eg.password} name="password" type="password" minLength={up ? 10 : undefined} maxLength={128} autoComplete={up ? "new-password" : "current-password"} hint={up ? a.passwordHint : undefined} />
        <Button size="lg" className="w-full" busy={busy}>{up ? a.signUp : a.signIn}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">{up ? a.haveAccount : a.noAccount} <Link className="link" href={`/${locale}/${up ? "sign-in" : "sign-up"}${query}`}>{up ? a.signIn : t.user.start}</Link></p>
      {!up && <Link className="link mt-2 inline-block py-2" href={`/${locale}/forgot-password`}>{a.forgot}</Link>}
    </div>
  );
}

export function ForgotForm() {
  const { locale, t } = useLocale();
  const { busy, run } = useSubmit();
  const [sent, setSent] = useState(false);
  return (
    <div className="w-full">
      <h1 className="text-3xl">{t.auth.forgotTitle}</h1>
      <p className="mt-2 text-muted-foreground">{sent ? t.auth.sent : t.auth.forgotLead}</p>
      {!sent && (
        <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); const email = value(e.currentTarget, "email"); run(() => client.requestPasswordReset({ email, redirectTo: `/${locale}/reset-password` }), () => setSent(true)); }}>
          <Field label={t.auth.email} placeholder={t.auth.eg.email} name="email" type="email" autoComplete="email" />
          <Button size="lg" className="w-full" busy={busy}>{t.auth.send}</Button>
        </form>
      )}
      <Link className="link mt-5 inline-block py-2" href={`/${locale}/sign-in`}>{t.auth.signIn}</Link>
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { locale, t } = useLocale();
  const { busy, run } = useSubmit();
  useEffect(() => {
    if (!token) toast("error", t.auth.errors.INVALID_TOKEN);
  }, [token, t]);
  return (
    <div className="w-full">
      <h1 className="text-3xl">{t.auth.newTitle}</h1>
      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); const newPassword = value(e.currentTarget, "password"); run(() => client.resetPassword({ newPassword, token }), () => { toast("success", t.settings.saved); setTimeout(() => location.assign(`/${locale}/sign-in`), 900); }); }}>
        <Field label={t.auth.password} placeholder={t.auth.eg.newPassword} name="password" type="password" minLength={10} maxLength={128} autoComplete="new-password" hint={t.auth.passwordHint} />
        <Button size="lg" className="w-full" busy={busy} disabled={!token}>{t.auth.save}</Button>
      </form>
    </div>
  );
}
