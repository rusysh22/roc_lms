import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import type { Locale } from "@/content/types";
import { auth } from "./auth";
import { db } from "./db";
import { due, recheckLater } from "./license";

/** Signed-in user, read from the database so role and access are never stale. */
export const getUser = cache(async () => {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = await db().user.findUnique({ where: { id: session.user.id }, include: { license: true } });
  const license = user?.license;
  // Renewals and suspensions arrive in the background, so no page waits for Berlanggan.
  if (license && due(license)) after(() => recheckLater(license));
  return user;
});
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser(locale: Locale, next: string) {
  const user = await getUser();
  if (!user) redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}${next}`)}`);
  return user;
}
export async function requireAdmin() {
  const user = await getUser();
  if (user?.role !== "ADMIN") notFound();
  return user;
}
