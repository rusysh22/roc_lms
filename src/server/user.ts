import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Locale } from "@/content/types";
import { auth } from "./auth";
import { db } from "./db";

/** Signed-in user, read from the database so role and access are never stale. */
export const getUser = cache(async () => {
  const session = await auth().api.getSession({ headers: await headers() });
  return session ? db().user.findUnique({ where: { id: session.user.id } }) : null;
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
