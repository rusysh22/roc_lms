import { z } from "zod";
import { charms, tiers } from "@/content/crests";
import { looks } from "@/content/seasons";
import { shortcutGroups } from "@/content/shortcuts";
import { certMetrics, certTiers } from "@/content/certificates";
import { audiences, channelKinds, locales, covers, topicIds } from "@/content/types";
import { cleanState, labKinds } from "@/lib/lab";
import { periods, providers } from "@/lib/billing";
import { ALL_FUNCTIONS } from "@/lib/sheet/functions";
import { MAX_ROWS } from "@/lib/sheet/parser";

/** Shapes accepted from the CMS. Unknown keys are dropped. */
const text = (max: number) =>
  z.object({ id: z.string().trim().max(max), en: z.string().trim().max(max) }).transform((v) => ({ id: v.id, en: v.en || v.id }));
const address = z.string().regex(/^[A-Z][1-9]\d{0,2}$/).refine((a) => Number(a.slice(1)) <= MAX_ROWS);
export const slugShape = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(70);
const cells = z.record(address, z.string().max(400)).refine((c) => Object.keys(c).length <= 600);
const filled = cells.transform((c) => Object.fromEntries(Object.entries(c).filter(([, v]) => v !== "")));
const formats = z.record(address, z.enum(["idr", "num", "pct", "date"])).optional();

const block = z.discriminatedUnion("k", [
  z.object({ k: z.enum(["p", "h", "tip"]), text: text(3000) }),
  z.object({ k: z.literal("video"), youtubeId: z.string().regex(/^([\w-]{11})?$/), title: text(160) }),
  z.object({ k: z.literal("sheet"), cells: filled, formats, caption: text(400), select: address.optional() }),
  z.object({ k: z.literal("lab"), lab: z.enum(labKinds), data: z.string().trim().max(6000).refine((d) => d.split("\n").length <= 60), task: text(400), goal: z.record(z.string().max(12), z.string().max(80)) }).transform((b) => ({ ...b, goal: cleanState(b.lab, b.goal) })),
  z.object({ k: z.literal("keys"), group: z.enum(shortcutGroups) }),
]);
const question = z.object({ q: text(400), options: z.array(text(200)).max(6), answer: z.number().int().min(0).max(5), why: text(400) });
const base = { slug: z.union([slugShape, z.literal("")]), title: text(120), minutes: z.number().int().min(1).max(240) };
const lesson = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("read"), blocks: z.array(block).max(60) }),
  z.object({ ...base, type: z.literal("quiz"), questions: z.array(question).max(30) }),
  z.object({ ...base, type: z.literal("practice"), exercise: z.string().max(80) }),
]);
export const courseShape = z.object({
  title: text(90), summary: text(240), color: z.enum(covers), cover: z.string().trim().max(24),
  outcomes: z.array(text(140)).max(8).transform((list) => list.filter((o) => o.id)),
  badge: z.object({ tier: z.enum(tiers), charm: z.enum(charms), name: text(40) }).optional(),
  modules: z.array(z.object({ title: text(90), free: z.boolean().optional(), lessons: z.array(lesson).max(60) })).max(20),
});
export const exerciseShape = z.object({
  title: text(120), story: text(600), task: text(600), topic: z.enum(topicIds), level: z.enum(["easy", "medium", "hard", "case"]), free: z.boolean().optional(),
  cells: filled, formats, solution: filled, vary: cells.optional(),
  requires: z.array(z.string().refine((f) => ALL_FUNCTIONS.includes(f))).max(8),
  hints: z.array(text(400)).max(6).transform((list) => list.filter((h) => h.id)),
});
export const siteShape = z.object({
  languages: z.array(z.enum(locales)).min(1).max(locales.length).refine((l) => new Set(l).size === l.length).optional(),
  price: z.number().int().min(1000).max(100_000_000), priceBefore: z.number().int().min(0).max(100_000_000),
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "").replace(/^0/, "62")).refine((v) => v === "" || /^\d{9,15}$/.test(v)),
  promos: z.array(z.object({
    title: text(80).refine((v) => v.id !== ""), text: text(160), button: text(40).refine((v) => v.id !== ""), color: z.enum(covers),
    // Only pages of this site and secure links, never scripts.
    href: z.string().trim().max(300).regex(/^(https:\/\/[^\s/]+|\/(?!\/))\S*$/),
  })).max(6).optional(),
  season: z.object({
    mode: z.enum(["off", "auto", "pick"]), pick: z.enum(looks), skip: z.array(z.enum(looks)).max(looks.length),
    moments: z.array(z.object({ look: z.enum(looks), title: text(40), from: z.iso.date(), to: z.iso.date() }).refine((m) => m.from <= m.to)).max(12),
  }).optional(),
  billing: z.object({
    provider: z.enum(providers), period: z.enum(periods),
    // People paste the whole product address, so the name is taken out of it.
    slug: z.string().trim().max(300).transform((v) => /\/p\/([^/?#]+)/.exec(v)?.[1] ?? v).pipe(z.string().regex(/^[a-z0-9-]*$/i).max(120)),
    link: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/[^\s/]+\S*$/.test(v)),
  }).refine((b) => (b.provider !== "berlanggan" || b.slug !== "") && (b.provider !== "link" || b.link !== "")).optional(),
  seller: z.object({ name: z.string().trim().max(80), address: z.string().trim().max(300), email: z.union([z.literal(""), z.email().max(120)]), tax: z.string().trim().max(40) }).optional(),
  instructions: z.string().trim().max(2000), privacy: text(20_000), terms: text(20_000),
});

/** Secure addresses only, never scripts. */
const secure = z.string().trim().max(400).regex(/^https:\/\/[^\s/]+\S*$/);
export const talkShape = z.object({
  kind: z.string().min(1).max(60), title: text(120), summary: text(240), about: text(4000), speaker: z.string().trim().max(80), role: text(120), color: z.enum(covers),
  start: z.union([z.literal(""), z.iso.datetime()]), minutes: z.number().int().min(0).max(600), who: z.enum(audiences),
  join: z.union([z.literal(""), secure]), youtubeId: z.string().regex(/^([\w-]{11})?$/),
});
const named = (max: number) => text(max).refine((v) => v.id !== "");
/** New categories come without an id. */
export const categoryShape = z.array(z.object({ id: z.union([slugShape, z.literal("")]), name: named(40) })).min(1).max(30);
export const communityShape = z.array(z.object({ kind: z.enum(channelKinds), name: named(60), text: text(160), href: secure, who: z.enum(audiences) })).max(12);
export const certShape = z.object({
  programs: z.array(z.object({
    id: z.union([slugShape, z.literal("")]), on: z.boolean(), tier: z.enum(certTiers), title: named(60), about: text(200),
    needs: z.array(z.object({ metric: z.enum(certMetrics), goal: z.number().int().min(1).max(9999) })).max(certMetrics.length).refine((l) => new Set(l.map((n) => n.metric)).size === l.length),
    courses: z.array(slugShape).max(30),
  }).refine((p) => p.needs.length + p.courses.length > 0, { path: ["needs"] })).max(12),
  signer: z.object({ name: z.string().trim().max(60), role: text(80), sign: z.string().max(9000).regex(/^[ML\d .]*$/) }),
});

export const slugify = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56).replace(/-+$/, "") || "baru";
export function unique(wanted: string, taken: { has(v: string): boolean }) {
  if (!taken.has(wanted)) return wanted;
  let n = 2;
  while (taken.has(`${wanted}-${n}`)) n++;
  return `${wanted}-${n}`;
}
