import "server-only";
import { randomBytes } from "node:crypto";
import type { Locale } from "@/content/types";
import { Prisma } from "@/generated/prisma/client";
import { fill, messages } from "@/i18n/messages";
import { auth } from "./auth";
import { db } from "./db";
import { sendMail } from "./mail";

type NewLearner = { name: string; email: string; note: string; password: string | null; locale: Locale; full: boolean; until: Date | null };
/** Null when the email already has an account. */
export async function createLearner(d: NewLearner) {
  const ctx = await auth().$context;
  const id = randomBytes(16).toString("hex");
  const password = d.password && (await ctx.password.hash(d.password));
  try {
    await db().user.create({ data: {
      // The owner vouches for the address, so the learner is not asked to confirm it again.
      id, name: d.name, email: d.email, emailVerified: true, ownerNote: d.note, premiumAt: d.full ? new Date() : null, premiumUntil: d.until,
      ...(password && { accounts: { create: { id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", password } } }),
    } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null;
    throw e;
  }
  if (password) return { id, link: null, sent: false };
  // The same kind of token as "forgot password", only with a longer life. It works once.
  const token = randomBytes(24).toString("base64url");
  await ctx.internalAdapter.createVerificationValue({ identifier: `reset-password:${token}`, value: id, expiresAt: new Date(Date.now() + 7 * 86400_000) });
  const link = `${new URL(ctx.options.baseURL as string).origin}/${d.locale}/reset-password?token=${token}`;
  const t = messages[d.locale].invite;
  const sent = await sendMail({ to: d.email, subject: t.subject, text: fill(t.body, { name: d.name, email: d.email, url: link }) }).catch((e) => { console.error("Invitation was not sent:", e instanceof Error ? e.message : e); return false; });
  return { id, link, sent };
}
