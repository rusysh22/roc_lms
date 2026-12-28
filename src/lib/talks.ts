import type { Audience, Category, ChannelKind, Talk } from "@/content/types";

/** Where every site starts. The owner renames, adds, and removes them. */
export const defaultCategories: Category[] = [
  { id: "webinar", name: { id: "Webinar", en: "Webinar" } }, { id: "sharing", name: { id: "Sharing session", en: "Sharing session" } }, { id: "tips", name: { id: "Tips Excel", en: "Excel tips" } },
];

export type Phase = "soon" | "live" | "video" | "wait";
const MIN = 60_000;
/** Where a session is now. After the end it waits for its recording. A video without a schedule is ready right away. */
export function phaseOf(t: Pick<Talk, "start" | "minutes" | "youtubeId">, now = new Date()): Phase {
  const start = t.start ? Date.parse(t.start) : NaN;
  if (now.getTime() < start) return "soon";
  if (now.getTime() < start + t.minutes * MIN) return "live";
  return t.youtubeId ? "video" : "wait";
}
export type Gate = "open" | "sign-in" | "premium";
export const gateOf = (who: Audience, viewer: { full: boolean } | null): Gate =>
  who === "all" || (who === "member" && viewer) || viewer?.full ? "open" : viewer ? "premium" : "sign-in";

/** Nearest session first, then recordings with the newest first. */
export function sortTalks<T extends Pick<Talk, "start" | "minutes" | "youtubeId" | "added">>(list: T[], now = new Date()) {
  const next = list.filter((t) => ["soon", "live"].includes(phaseOf(t, now))).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  // A video without a schedule counts from the day it was added.
  const time = (t: T) => Date.parse(t.start || t.added || "") || 0;
  const videos = list.filter((t) => phaseOf(t, now) === "video").sort((a, b) => time(b) - time(a));
  return { next, videos };
}

/** Start and end of the sessions ahead, for the sign in the menu. */
export const runsOf = (list: Pick<Talk, "start" | "minutes">[], now: number) =>
  list.filter((t) => t.start).map((t) => [Date.parse(t.start), Date.parse(t.start) + t.minutes * MIN] as const).filter(([, end]) => end > now).sort((a, b) => a[0] - b[0]).slice(0, 5);
export type Runs = ReturnType<typeof runsOf>;
export const liveIn = (runs: Runs, now: number) => runs.some(([from, to]) => from <= now && now < to);

/** Days, hours, and minutes until a moment. Never negative. */
export function until(start: string, now: number) {
  const left = Math.max(0, Math.ceil((Date.parse(start) - now) / MIN));
  return { days: Math.floor(left / 1440), hours: Math.floor((left % 1440) / 60), minutes: left % 60 };
}
/** What a date field shows, in Jakarta time, and back. */
export const toField = (iso: string) => (iso ? new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16) : "");
export const fromField = (v: string) => (v ? new Date(`${v}:00+07:00`).toISOString() : "");

export const youtubeId = (s: string) => /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/.exec(s)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : "");

const hosts: [RegExp, ChannelKind][] = [
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(^|\.)(t\.me|telegram\.(me|org))$/, "telegram"], [/(^|\.)(discord\.(gg|com))$/, "discord"], [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.(me|com))$/, "facebook"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)threads\.(net|com)$/, "threads"], [/(^|\.)(x|twitter)\.com$/, "x"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"], [/(^|\.)line\.me$/, "line"], [/(^|\.)slack\.com$/, "slack"], [/(^|\.)signal\.(group|me|org)$/, "signal"],
];
/** Names of the places are the same in every language. A plain link has none. */
export const channelNames: Record<ChannelKind, string> = { whatsapp: "WhatsApp", telegram: "Telegram", discord: "Discord", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok", threads: "Threads", x: "X", linkedin: "LinkedIn", line: "LINE", slack: "Slack", signal: "Signal", link: "" };
/** The place is recognised from its address, so the owner only pastes a link. Short links need a choice by hand. */
export function channelKind(href: string): ChannelKind {
  try { const { hostname } = new URL(href.trim()); return hosts.find(([r]) => r.test(hostname))?.[1] ?? "link"; } catch { return "link"; }
}

const esc = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
const size = (s: string) => new TextEncoder().encode(s).length;
const stamp = (d: number) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
/** Calendar files break lines after 75 bytes. */
function fold(line: string) {
  const out: string[] = [];
  let now = "";
  for (const ch of line) {
    if (size(now + ch) > (out.length ? 73 : 74)) { out.push(now); now = ""; }
    now += ch;
  }
  return [...out, now].join("\r\n ");
}
export function calendar(t: { slug: string; title: string; text: string; start: string; minutes: number; url: string; place: string }, now = Date.now()) {
  const start = Date.parse(t.start);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ExcelHack Academy//Webinar//ID", "BEGIN:VEVENT", `UID:${t.slug}@${new URL(t.url).hostname}`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + t.minutes * MIN)}`,
    `SUMMARY:${esc(t.title)}`, `DESCRIPTION:${esc([t.text, t.url].filter(Boolean).join("\n\n"))}`, `URL:${t.url}`, `LOCATION:${esc(t.place)}`,
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", `DESCRIPTION:${esc(t.title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
