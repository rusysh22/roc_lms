import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import type { Locale } from "@/content/types";
import { messages } from "@/i18n/messages";
import { safeNext } from "@/lib/safe-next";
import { googleReady } from "@/server/auth";
import { getUser } from "@/server/user";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; error?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: messages[(await params).locale as Locale]?.auth.signUpTitle };
}
export default async function Page({ params, searchParams }: Props) {
  const locale = (await params).locale as Locale;
  const { next, error } = await searchParams;
  const target = safeNext(next, locale);
  if (await getUser()) redirect(target ?? `/${locale}/dashboard`);
  return <AuthForm mode="signUp" google={googleReady()} next={target} failed={Boolean(error)} />;
}
