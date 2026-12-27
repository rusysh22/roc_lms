"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales, type Course, type Exercise, type SiteData } from "@/content/types";
import { readFilters, type LearnerFilters } from "@/lib/learner-filters";
import { getPlans } from "./berlanggan";
import { siteShape, slugify, unique } from "./content-schema";
import { db } from "./db";
import { changeAccess } from "./learners";
import { blankCourse, blankExercise, change, fail, json, storeCourse, storeExercise, usedIn, type SaveResult } from "./store";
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
  await change((tx) => tx.site.update({ where: { id: 1 }, data: { data: json(parsed.data) } }));
  return { ok: true, data: parsed.data };
}

/** Looks at the real product, so a typing mistake shows before learners meet it. */
export async function testBerlanggan(input: string) {
  await requireAdmin();
  const slug = siteShape.shape.billing.unwrap().shape.slug.safeParse(input);
  const plans = slug.success ? await getPlans(slug.data, true) : null;
  return plans && plans.map(({ name, price, period }) => ({ name, price, period }));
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
