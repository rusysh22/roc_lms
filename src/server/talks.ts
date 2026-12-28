import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import type { Category, Channel, Locale, Talk } from "@/content/types";
import { gateOf, phaseOf, sortTalks } from "@/lib/talks";
import { isFull } from "./access";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { getUser } from "./user";

type Viewer = Awaited<ReturnType<typeof getUser>>;
const seen = (user: Viewer) => user && { full: isFull(user) };

/** One session as this visitor may see it. The room and the video stay on the server until they may open it. */
export function talkView(t: Talk, user: Viewer, l: Locale, categories: Category[] = [], now = new Date()) {
  const [gate, phase] = [gateOf(t.who, seen(user)), phaseOf(t, now)];
  const open = gate === "open";
  return {
    slug: t.slug, kind: t.kind, category: categories.find((c) => c.id === t.kind)?.name[l] ?? "", title: t.title[l], summary: t.summary[l], about: t.about[l], speaker: t.speaker, role: t.role[l], color: t.color, start: t.start, added: t.added ?? "", minutes: t.minutes, who: t.who, gate, phase,
    join: open && (phase === "soon" || phase === "live") ? t.join : "",
    // A stream on YouTube already has an address while it is live.
    video: open && (phase === "video" || phase === "live") ? t.youtubeId : "",
    // Our own address. The mark after it changes with the video and does not tell its code.
    thumb: t.youtubeId && phase === "video" ? `/api/talks/${t.slug}/thumb?v=${createHash("sha256").update(t.youtubeId).digest("hex").slice(0, 8)}` : "",
  };
}
export type TalkStats = { views: number; likes: number; liked: boolean };
export type TalkView = ReturnType<typeof talkView> & TalkStats;

/** Views and likes, read fresh because they change without a new catalog. */
export const talkStats = cache(async (): Promise<(slug: string) => TalkStats> => {
  const me = (await getUser())?.id ?? "";
  const rows = await db().$queryRaw<(TalkStats & { slug: string })[]>`
    SELECT t.slug, t.views, COUNT(k."userId")::int AS likes, COALESCE(BOOL_OR(k."userId" = ${me}), false) AS liked
    FROM "Talk" t LEFT JOIN "TalkLike" k ON k.slug = t.slug WHERE t.status <> 'DELETED' GROUP BY t.slug`;
  const all = new Map(rows.map(({ slug, ...r }) => [slug, r]));
  return (slug) => all.get(slug) ?? { views: 0, likes: 0, liked: false };
});

/** A published session, or a draft when the owner looks at it. */
export const oneTalk = cache(async (slug: string) => {
  const live = (await getCatalog()).talks.find((t) => t.slug === slug);
  if (live || (await getUser())?.role !== "ADMIN") return live;
  return (await db().talk.findFirst({ where: { slug, status: "DRAFT" } }))?.data as unknown as Talk | undefined;
});
export const talksFor = cache(async (l: Locale) => {
  const [user, { talks, categories }, stats] = [await getUser(), await getCatalog(), await talkStats()];
  const now = new Date();
  const view = (t: Talk): TalkView => ({ ...talkView(t, user, l, categories, now), ...stats(t.slug) });
  const { next, videos } = sortTalks(talks, now);
  return { next: next.map(view), videos: videos.map(view) };
});

export function channelView(c: Channel, user: Viewer, l: Locale) {
  const gate = gateOf(c.who, seen(user));
  return { kind: c.kind, name: c.name[l], text: c.text[l], gate, href: gate === "open" ? c.href : "" };
}
export type ChannelView = ReturnType<typeof channelView>;
