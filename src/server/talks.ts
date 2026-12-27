import "server-only";
import { cache } from "react";
import type { Channel, Locale, Talk } from "@/content/types";
import { gateOf, phaseOf, sortTalks } from "@/lib/talks";
import { isFull } from "./access";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { getUser } from "./user";

type Viewer = Awaited<ReturnType<typeof getUser>>;
const seen = (user: Viewer) => user && { full: isFull(user) };

/** One session as this visitor may see it. The room and the video stay on the server until they may open it. */
export function talkView(t: Talk, user: Viewer, l: Locale, now = new Date()) {
  const [gate, phase] = [gateOf(t.who, seen(user)), phaseOf(t, now)];
  const open = gate === "open";
  return {
    slug: t.slug, kind: t.kind, title: t.title[l], summary: t.summary[l], about: t.about[l], speaker: t.speaker, role: t.role[l], color: t.color, start: t.start, minutes: t.minutes, who: t.who, gate, phase,
    join: open && (phase === "soon" || phase === "live") ? t.join : "",
    // A stream on YouTube already has an address while it is live.
    video: open && (phase === "video" || phase === "live") ? t.youtubeId : "",
  };
}
export type TalkView = ReturnType<typeof talkView>;

/** A published session, or a draft when the owner looks at it. */
export const oneTalk = cache(async (slug: string) => {
  const live = (await getCatalog()).talks.find((t) => t.slug === slug);
  if (live || (await getUser())?.role !== "ADMIN") return live;
  return (await db().talk.findFirst({ where: { slug, status: "DRAFT" } }))?.data as unknown as Talk | undefined;
});
export const talksFor = cache(async (l: Locale) => {
  const [user, { talks }] = [await getUser(), await getCatalog()];
  const now = new Date();
  const { next, videos } = sortTalks(talks, now);
  return { next: next.map((t) => talkView(t, user, l, now)), videos: videos.map((t) => talkView(t, user, l, now)) };
});

export function channelView(c: Channel, user: Viewer, l: Locale) {
  const gate = gateOf(c.who, seen(user));
  return { kind: c.kind, name: c.name[l], text: c.text[l], gate, href: gate === "open" ? c.href : "" };
}
export type ChannelView = ReturnType<typeof channelView>;
