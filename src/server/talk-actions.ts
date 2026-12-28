"use server";
import { cookies } from "next/headers";
import { z } from "zod";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { talkView } from "./talks";
import { getUser } from "./user";

const SEEN = "eh_seen";
/** A published video this visitor may open. */
async function openVideo(input: unknown) {
  const slug = z.string().max(80).parse(input);
  const [talk, user] = [(await getCatalog()).talks.find((t) => t.slug === slug), await getUser()];
  return { slug, user, open: Boolean(talk && talkView(talk, user, "id").video) };
}

/** Counts a view when play is pressed, once a day for each browser. */
export async function seeTalk(input: string) {
  const { slug, open } = await openVideo(input);
  if (!open) return;
  const jar = await cookies();
  const seen = (jar.get(SEEN)?.value ?? "").split(".").filter(Boolean);
  if (seen.includes(slug)) return;
  jar.set(SEEN, [...seen, slug].slice(-30).join("."), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && (process.env.BETTER_AUTH_URL ?? "").startsWith("https"), maxAge: 86_400, path: "/" });
  // Written directly, so counting never looks like an edit of the content.
  await db().$executeRaw`UPDATE "Talk" SET views = views + 1 WHERE slug = ${slug}`;
}

export async function likeTalk(input: string, on: boolean) {
  const { slug, user, open } = await openVideo(input);
  if (!user || !open) return null;
  const key = { slug, userId: user.id };
  if (z.boolean().parse(on)) await db().talkLike.createMany({ data: [key], skipDuplicates: true });
  else await db().talkLike.deleteMany({ where: key });
  return { likes: await db().talkLike.count({ where: { slug } }) };
}
