/** Where visitors come from and what they open. Everything here is plain text work, so it can be tested without a server. */
export const ranges = [7, 30, 90] as const;
export type Range = (typeof ranges)[number];
export const readRange = (v: unknown): Range => ranges.find((r) => String(r) === v) ?? 30;

/** Names we know. Anything else keeps the name it came with. */
export const channels = ["direct", "google", "instagram", "tiktok", "youtube", "facebook", "whatsapp", "telegram", "linkedin", "x", "threads", "email", "bing"] as const;
const hosts: [RegExp, (typeof channels)[number]][] = [
  [/(^|\.)google\.[a-z.]+$/, "google"], [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "facebook"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(^|\.)(t\.me|telegram\.org)$/, "telegram"], [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"], [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"], [/(^|\.)threads\.(net|com)$/, "threads"], [/(^|\.)bing\.com$/, "bing"],
];
const alias: Record<string, (typeof channels)[number]> = { ig: "instagram", insta: "instagram", tt: "tiktok", yt: "youtube", fb: "facebook", meta: "facebook", wa: "whatsapp", tg: "telegram", twitter: "x", newsletter: "email", adwords: "google" };
/** Coming back from signing in is not a new source. */
const own = /^(accounts\.google\.[a-z.]+|accounts\.youtube\.com)$/;

export const slug = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60);
export type Origin = { source: string; medium: string; campaign: string };
export type Arrival = { ref?: string; source?: string; medium?: string; campaign?: string; click?: string };

/** A link with utm_source says it best, then the paid click, then the page the visitor came from. */
export function originOf(a: Arrival, home: string): Origin {
  const [medium, campaign, named] = [slug(a.medium ?? ""), slug(a.campaign ?? ""), slug(a.source ?? "")];
  if (named) return { source: alias[named] ?? hosts.find(([r]) => r.test(named))?.[1] ?? named, medium, campaign };
  const paid = { gclid: "google", ttclid: "tiktok" }[a.click ?? ""];
  if (paid) return { source: paid, medium: medium || "ads", campaign };
  let host = "";
  try { host = a.ref ? new URL(a.ref).hostname.toLowerCase() : ""; } catch { /* An odd address counts as none. */ }
  if (!host || host === home || own.test(host)) return { source: "direct", medium, campaign };
  return { source: hosts.find(([r]) => r.test(host))?.[1] ?? slug(host.replace(/^www\./, "")), medium, campaign };
}
export function readOrigin(v: unknown): Origin | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const [source, medium, campaign] = [o.source, o.medium, o.campaign].map((x) => (typeof x === "string" ? x : ""));
  return source ? { source, medium, campaign } : null;
}

const sections = ["courses", "cases", "practice", "content", "functions", "shortcuts", "community", "leaderboard", "pricing", "privacy", "terms", "certificate", "dashboard", "progress", "settings", "welcome", "orders", "learn", "sign-in", "sign-up"];
const deep = ["courses", "cases", "content", "functions", "learn", "practice"];
/** The page without language and without anything personal. Unknown addresses are null, so nobody can fill the list with made-up ones. */
export function pageOf(path: string, known: (section: string, slug: string) => boolean): string | null {
  const [lang, section, name] = path.split(/[?#]/)[0].split("/").slice(1);
  if (!/^(id|en)$/.test(lang ?? "")) return null;
  if (!section) return "/";
  if (!sections.includes(section)) return null;
  return name && deep.includes(section) && known(section, name) ? `/${section}/${name}` : `/${section}`;
}

export const isBot = (agent: string) => !agent || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch|facebookexternalhit|whatsapp\//i.test(agent);
export const deviceKinds = ["phone", "tablet", "computer"] as const;
export const deviceKind = (agent: string): (typeof deviceKinds)[number] => (/iPad|Tablet|Android(?!.*Mobile)/i.test(agent) ? "tablet" : /Mobi|iPhone|Android/i.test(agent) ? "phone" : "computer");

/** A link that tells the studio where its visitors came from. */
export function campaignLink(base: string, path: string, o: Origin) {
  const url = new URL(path, base);
  for (const [k, v] of Object.entries(o)) if (slug(v)) url.searchParams.set(`utm_${k}`, slug(v));
  return url.href;
}

const brands: Record<string, string> = { youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn", whatsapp: "WhatsApp" };
/** "instagram" becomes Instagram. A website keeps its own address. */
export const channelName = (source: string, names: Record<string, string>) => names[source] ?? brands[source] ?? ((channels as readonly string[]).includes(source) ? source[0].toUpperCase() + source.slice(1) : source);
