"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { programKey, type Program, type Signer } from "@/content/certificates";
import { locales, type Category, type Channel, type Course, type Exercise, type SiteData, type Talk } from "@/content/types";
import { periods } from "@/lib/billing";
import { methods } from "@/lib/invoice";
import { leadStages } from "@/lib/leads";
import { jakartaDay } from "@/lib/progress";
import { readFilters, type LearnerFilters } from "@/lib/learner-filters";
import { getPlans } from "./berlanggan";
import { getCatalog } from "./catalog";
import { categoryShape, certShape, communityShape, siteShape, slugify, unique } from "./content-schema";
import { db } from "./db";
import { sendInvoice, mailInvoice } from "./invoice";
import { changeAccess } from "./learners";
import { createLearner } from "./new-learner";
import { openOrder, settleOrder } from "./orders";
import { youtubeId } from "@/lib/talks";
import { youtubeTitle } from "./youtube";
import { blankCourse, blankExercise, change, fail, json, storeCourse, storeExercise, storeTalk, usedIn, type SaveResult } from "./store";
import { requireAdmin } from "./user";

export type { SaveResult };
const statusShape = z.enum(["DRAFT", "PUBLISHED"]);
const titleShape = z.string().trim().min(2).max(90);
const locale = (l: string) => z.enum(locales).parse(l);

export async function createCourse(l: string, kind: "course" | "case", form: FormData) {
  await requireAdmin();
  const title = titleShape.parse(form.get("title"));
  const isCase = z.enum(["course", "case"]).parse(kind) === "case";
  const slug = await change(async (tx) => {
    const rows = await tx.course.findMany({ select: { slug: true, position: true } });
    const made = unique(slugify(title), new Set(rows.map((r) => r.slug)));
    const data = blankCourse(made, isCase ? "case" : "course", title);
    await tx.course.create({ data: { slug: made, position: Math.max(0, ...rows.map((r) => r.position + 1)), data: json(data) } });
    return made;
  });
  redirect(`/${locale(l)}/admin/${isCase ? "cases" : "courses"}/${slug}`);
}

export async function saveCourse(slug: string, input: unknown, status: string): Promise<SaveResult<Course>> {
  await requireAdmin();
  const next = statusShape.parse(status);
  return change((tx) => storeCourse(tx, slug, input, next));
}

export async function deleteCourse(slug: string): Promise<SaveResult<null>> {
  await requireAdmin();
  await change((tx) => tx.course.update({ where: { slug }, data: { status: "DELETED" } }));
  return { ok: true, data: null };
}

/** The on and off switch in lists. Goes through the same checks as the editor. */
export async function setCourseLive(slug: string, on: boolean): Promise<SaveResult<Course>> {
  await requireAdmin();
  const row = await db().course.findUnique({ where: { slug } });
  if (!row) return fail("gone");
  const r = await saveCourse(slug, row.data, on ? "PUBLISHED" : "DRAFT");
  if (r.ok) refresh();
  return r;
}
export async function setExerciseLive(id: string, on: boolean): Promise<SaveResult<Exercise>> {
  await requireAdmin();
  const row = await db().exercise.findUnique({ where: { id } });
  if (!row) return fail("gone");
  const r = await saveExercise(id, row.data, on ? "PUBLISHED" : "DRAFT");
  if (r.ok) refresh();
  return r;
}

/** Moves a course past `by` neighbours of the same kind. */
export async function moveCourse(slug: string, by: number) {
  await requireAdmin();
  z.number().int().parse(by);
  await change(async (tx) => {
    const rows = await tx.course.findMany({ where: { status: { not: "DELETED" } }, orderBy: [{ position: "asc" }, { slug: "asc" }] });
    const me = rows.find((r) => r.slug === slug);
    if (!me) return;
    const peers = rows.filter((r) => (r.data as unknown as Course).kind === (me.data as unknown as Course).kind);
    const from = peers.indexOf(me);
    const next = [...peers];
    next.splice(from, 1);
    next.splice(Math.min(peers.length - 1, Math.max(0, from + by)), 0, me);
    // Other kinds keep their places in the shared list.
    const mixed = rows.map((r) => (peers.includes(r) ? next.shift()! : r));
    for (const [position, r] of mixed.entries()) if (r.position !== position) await tx.course.update({ where: { slug: r.slug }, data: { position } });
  });
  refresh();
}

export async function createExercise(l: string, form: FormData) {
  await requireAdmin();
  const title = titleShape.parse(form.get("title"));
  const id = await change(async (tx) => {
    const rows = await tx.exercise.findMany({ select: { id: true, position: true } });
    const made = unique(slugify(title), new Set(rows.map((r) => r.id)));
    const data = blankExercise(made, title);
    await tx.exercise.create({ data: { id: made, position: Math.max(0, ...rows.map((r) => r.position + 1)), data: json(data) } });
    return made;
  });
  redirect(`/${locale(l)}/admin/exercises/${id}`);
}

export async function saveExercise(id: string, input: unknown, status: string): Promise<SaveResult<Exercise>> {
  await requireAdmin();
  const next = statusShape.parse(status);
  return change((tx) => storeExercise(tx, id, input, next));
}

export async function deleteExercise(id: string): Promise<SaveResult<null>> {
  await requireAdmin();
  const used = await change(async (tx) => {
    const names = await usedIn(tx, id);
    if (!names) await tx.exercise.update({ where: { id }, data: { status: "DELETED" } });
    return names;
  });
  return used ? fail("used", used) : { ok: true, data: null };
}

export async function saveSite(input: unknown): Promise<SaveResult<SiteData>> {
  await requireAdmin();
  const parsed = siteShape.safeParse(input);
  if (!parsed.success) return fail("site", parsed.error.issues[0]?.path.join("."));
  const data = await mergeSite(parsed.data, (old) => ({ community: old.community, categories: old.categories, programs: old.programs, signer: old.signer }));
  return { ok: true, data };
}
/** Settings live on several pages, so each one only replaces its own part. `keep` picks what stays as it is. */
function mergeSite(part: Partial<SiteData>, keep: (old: SiteData) => Partial<SiteData> = (old) => old) {
  return change(async (tx) => {
    const old = (await tx.site.findUniqueOrThrow({ where: { id: 1 } })).data as unknown as SiteData;
    const data = { ...keep(old), ...part } as SiteData;
    await tx.site.update({ where: { id: 1 }, data: { data: json(data) } });
    return data;
  });
}

export async function saveCommunity(input: unknown): Promise<SaveResult<Channel[]>> {
  await requireAdmin();
  const parsed = communityShape.safeParse(input);
  if (!parsed.success) return fail("community", String(Number(parsed.error.issues[0]?.path[0] ?? 0) + 1));
  await mergeSite({ community: parsed.data });
  return { ok: true, data: parsed.data };
}

export async function saveCategories(input: unknown): Promise<SaveResult<Category[]>> {
  await requireAdmin();
  const parsed = categoryShape.safeParse(input);
  if (!parsed.success) return fail("category", String(Number(parsed.error.issues[0]?.path[0] ?? 0) + 1));
  const taken = new Set(parsed.data.map((c) => c.id).filter(Boolean));
  const categories = parsed.data.map((c) => {
    const id = c.id || unique(slugify(c.name.id), taken);
    taken.add(id);
    return { ...c, id };
  });
  if (new Set(categories.map((c) => c.id)).size !== categories.length) return fail("shape", "id");
  const talks = await db().talk.findMany({ where: { status: { not: "DELETED" } }, select: { data: true } });
  const lost = (talks.map((r) => r.data as unknown as Talk)).find((t) => !taken.has(t.kind));
  if (lost) return fail("categoryUsed", lost.title.id);
  await mergeSite({ categories });
  refresh();
  return { ok: true, data: categories };
}

type CertSetup = { programs: Program[]; signer: Signer };
export async function saveCertificates(input: unknown): Promise<SaveResult<CertSetup>> {
  await requireAdmin();
  const parsed = certShape.safeParse(input);
  if (!parsed.success) { const [part, at] = parsed.error.issues[0]?.path ?? []; return part === "programs" ? fail("program", String(Number(at ?? 0) + 1)) : fail("signer"); }
  const given = parsed.data.programs.map((p) => p.id).filter(Boolean);
  if (new Set(given).size !== given.length) return fail("shape", "id");
  // A name that was used before stays taken, or its old holders would never get the new certificate.
  const used = await db().certificate.findMany({ where: { courseSlug: { startsWith: programKey("") } }, distinct: ["courseSlug"], select: { courseSlug: true } });
  const taken = new Set([...given, ...used.map((x) => x.courseSlug.slice(programKey("").length))]);
  const programs = parsed.data.programs.map((p) => {
    const id = p.id || unique(slugify(p.title.id), taken);
    taken.add(id);
    return { ...p, id };
  });
  await mergeSite({ programs, signer: parsed.data.signer });
  refresh();
  return { ok: true, data: { programs, signer: parsed.data.signer } };
}

const certCode = z.string().max(40);
/** Takes a certificate back, or gives it back. Its number stays used. */
export async function setCertificate(code: string, on: boolean) {
  await requireAdmin();
  await db().certificate.update({ where: { code: certCode.parse(code) }, data: { revokedAt: z.boolean().parse(on) ? null : new Date() } });
  refresh();
}
export async function renameCertificate(code: string, name: string) {
  await requireAdmin();
  await db().certificate.update({ where: { code: certCode.parse(code) }, data: { name: z.string().trim().min(2).max(80).parse(name) } });
  refresh();
}

/** A video only needs its link. Its title comes from YouTube when the owner leaves it empty. */
export async function createTalk(l: string, mode: "video" | "live", input: { title: string; link: string }): Promise<SaveResult<null>> {
  await requireAdmin();
  const video = z.enum(["video", "live"]).parse(mode) === "video" ? youtubeId(z.string().max(500).parse(input.link)) : "";
  if (mode === "video" && !video) return fail("link");
  const named = titleShape.safeParse(input.title.trim() || (video && (await youtubeTitle(video))));
  if (!named.success) return fail("title");
  const title = named.data;
  const kinds = (await getCatalog()).categories.map((c) => c.id);
  const kind = kinds.find((k) => k === (video ? "tips" : "webinar")) ?? kinds[0];
  const slug = await change(async (tx) => {
    const made = unique(slugify(title), new Set((await tx.talk.findMany({ select: { slug: true } })).map((r) => r.slug)));
    const data: Talk = { slug: made, kind, title: { id: title, en: title }, summary: { id: "", en: "" }, about: { id: "", en: "" }, speaker: "", role: { id: "", en: "" }, color: "blue", start: "", minutes: video ? 0 : 60, who: "member", join: "", youtubeId: video };
    await tx.talk.create({ data: { slug: made, data: json(data) } });
    return made;
  });
  redirect(`/${locale(l)}/admin/content/${slug}`);
}
export async function saveTalk(slug: string, input: unknown, status: string): Promise<SaveResult<Talk>> {
  await requireAdmin();
  const next = statusShape.parse(status);
  return change((tx) => storeTalk(tx, slug, input, next));
}
export async function setTalkLive(slug: string, on: boolean): Promise<SaveResult<Talk>> {
  await requireAdmin();
  const row = await db().talk.findUnique({ where: { slug } });
  if (!row) return fail("gone");
  const r = await saveTalk(slug, row.data, on ? "PUBLISHED" : "DRAFT");
  if (r.ok) refresh();
  return r;
}
export async function deleteTalk(slug: string): Promise<SaveResult<null>> {
  await requireAdmin();
  await change((tx) => tx.talk.update({ where: { slug }, data: { status: "DELETED" } }));
  return { ok: true, data: null };
}

/** Looks at the real product, so a typing mistake shows before learners meet it. */
export async function testBerlanggan(input: string) {
  await requireAdmin();
  const slug = siteShape.shape.billing.unwrap().shape.slug.safeParse(input);
  const plans = slug.success ? await getPlans(slug.data, true) : null;
  return plans && plans.map(({ name, price, period }) => ({ name, price, period }));
}

const newLearner = z.object({
  name: z.string().trim().min(2).max(80), email: z.email().max(254).transform((e) => e.toLowerCase()), note: z.string().trim().max(2000),
  password: z.string().min(10).max(128).nullable(), access: z.enum(["free", "forever", "until"]), until: z.iso.date().or(z.literal("")),
}).refine((d) => d.access !== "until" || d.until >= jakartaDay(), { path: ["until"] });
/** An account the owner makes. Without a password the answer holds an invitation link. */
export async function addLearner(l: string, input: z.input<typeof newLearner>): Promise<SaveResult<{ id: string; link: string | null; sent: boolean }>> {
  await requireAdmin();
  const form = newLearner.safeParse(input);
  if (!form.success) { const at = String(form.error.issues[0]?.path[0]); return fail(at === "email" ? "mail" : at); }
  const { access, until, ...rest } = form.data;
  const made = await createLearner({ ...rest, locale: locale(l), full: access !== "free", until: access === "until" ? new Date(`${until}T23:59:59+07:00`) : null });
  return made ? { ok: true, data: made } : fail("email");
}

/** How far the owner is with a lead. */
export async function setLeadStage(userId: string, stage: string) {
  await requireAdmin();
  await db().user.update({ where: { id: z.string().max(80).parse(userId) }, data: { leadStage: z.enum(leadStages).parse(stage) } });
  refresh();
}
/** The owner's private note about a learner. */
export async function saveNote(userId: string, note: string) {
  await requireAdmin();
  await db().user.update({ where: { id: z.string().max(80).parse(userId) }, data: { ownerNote: z.string().trim().max(2000).parse(note) } });
  refresh();
}
export async function setAccess(userId: string, on: boolean) {
  await requireAdmin();
  await changeAccess({ ids: [z.string().max(80).parse(userId)] }, z.boolean().parse(on));
  refresh();
}
/** For ticked people, or for everyone who matches the filters. Returns how many really changed. */
export async function setAccessMany(target: { ids: string[] } | { filters: LearnerFilters }, on: boolean) {
  await requireAdmin();
  const count = await changeAccess("ids" in target ? { ids: z.array(z.string().max(80)).min(1).max(5000).parse(target.ids) } : { filters: readFilters(target.filters) }, z.boolean().parse(on));
  refresh();
  return count;
}

const orderId = z.string().max(40);
/** A day that was typed, as noon in Jakarta. Payments cannot come from the future. */
const payDay = z.iso.date().refine((d) => d <= jakartaDay()).transform((d) => (d === jakartaDay() ? new Date() : new Date(`${d}T12:00:00+07:00`)));
const decision = z.discriminatedUnion("paid", [
  z.object({ paid: z.literal(true), method: z.enum(methods), day: payDay, mail: z.boolean() }),
  z.object({ paid: z.literal(false), reason: z.string().trim().max(300), mail: z.boolean() }),
]);
/** False when someone else decided first. */
export async function decideOrder(id: string, input: z.input<typeof decision>) {
  const admin = await requireAdmin();
  const d = decision.parse(input);
  const done = await settleOrder(orderId.parse(id), d.paid, admin.id, d.paid ? { method: d.method, at: d.day, mail: d.mail } : { reason: d.reason, mail: d.mail });
  refresh();
  return done;
}

const newOrder = z.object({ userId: z.string().min(1).max(80), amount: z.number().int().min(0).max(100_000_000), period: z.enum(periods), note: z.string().trim().max(2000), mail: z.boolean(), payment: z.object({ method: z.enum(methods), day: payDay }).nullable() });
/** An order the owner writes down, for example after a sale by chat. */
export async function addOrder(l: string, input: z.input<typeof newOrder>): Promise<SaveResult<string>> {
  const admin = await requireAdmin();
  const form = newOrder.safeParse(input);
  if (!form.success) return fail("order", String(form.error.issues[0]?.path[0] ?? ""));
  const d = form.data;
  const made = await db().$transaction(async (tx) => {
    // Locked like in createOrder, so a learner never has two waiting orders.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${d.userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: d.userId } });
    if (!user || user.role === "ADMIN") return fail("buyer");
    const waiting = await tx.order.findFirst({ where: { userId: user.id, status: "PENDING" } });
    if (waiting) return fail("waiting", waiting.id);
    return { ok: true as const, data: (await openOrder(tx, user, { amount: d.amount, period: d.period, locale: locale(l), by: admin.name, note: d.note })).id };
  });
  if (!made.ok) return made;
  // One email with the final state, not two in a row.
  if (d.payment) await settleOrder(made.data, true, admin.id, { method: d.payment.method, at: d.payment.day, mail: d.mail });
  else if (d.mail) mailInvoice(made.data);
  return made;
}

export async function resendInvoice(id: string) {
  const admin = await requireAdmin();
  const sent = await sendInvoice(orderId.parse(id), admin.name);
  refresh();
  return sent;
}
export async function saveOrderNote(id: string, note: string) {
  await requireAdmin();
  await db().order.update({ where: { id: orderId.parse(id) }, data: { note: z.string().trim().max(2000).parse(note) } });
  refresh();
}
export type Found = { id: string; name: string; email: string };
export async function findLearners(q: string): Promise<Found[]> {
  await requireAdmin();
  const like = { contains: z.string().trim().min(1).max(100).parse(q), mode: "insensitive" as const };
  return db().user.findMany({ where: { role: "LEARNER", OR: [{ name: like }, { email: like }] }, orderBy: { name: "asc" }, take: 6, select: { id: true, name: true, email: true } });
}
