"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { lessonsOf, locales, type Course, type Exercise, type SiteData } from "@/content/types";
import { labReady } from "@/lib/lab";
import { readFilters, type LearnerFilters } from "@/lib/learner-filters";
import { unfair } from "@/lib/sheet/fair";
import { functionsIn } from "@/lib/sheet/parser";
import type { Prisma } from "@/generated/prisma/client";
import { getPlans } from "./berlanggan";
import { courseShape, exerciseShape, siteShape, slugify, unique } from "./content-schema";
import { db, type Tx } from "./db";
import { changeAccess } from "./learners";
import { requireAdmin } from "./user";

/** `code` picks a message in src/i18n/cms.ts, `where` fills its blank. */
export type SaveResult<T = unknown> = { ok: true; data: T } | { ok: false; code: string; where?: string };
const fail = (code: string, where?: string): SaveResult<never> => ({ ok: false, code, where });
const statusShape = z.enum(["DRAFT", "PUBLISHED"]);
const titleShape = z.string().trim().min(2).max(90);
const json = (v: unknown) => v as Prisma.InputJsonValue;
const locale = (l: string) => z.enum(locales).parse(l);

/** Runs a content change and makes every server reload its catalog. */
function change<T>(work: (tx: Tx) => Promise<T>) {
  return db().$transaction(async (tx) => {
    // Updating the Site row first also makes content changes wait for each other.
    await tx.site.update({ where: { id: 1 }, data: { version: { increment: 1 } } });
    return work(tx);
  });
}
const issue = (e: z.ZodError) => fail("shape", e.issues[0]?.path.join(" ") ?? "");
const incomplete = (l: ReturnType<typeof lessonsOf>[number]["lesson"]) => {
  if (!l.title.id) return true;
  if (l.type === "practice") return !l.exercise;
  if (l.type === "quiz") return !l.questions.length || l.questions.some((q) => !q.q.id || q.options.length < 2 || q.options.some((o) => !o.id) || !q.options[q.answer]);
  return !l.blocks.length || l.blocks.some((b) => (b.k === "video" ? !b.youtubeId : b.k === "sheet" ? !Object.keys(b.cells).length : b.k === "lab" ? !b.task.id || !labReady(b) : b.k === "keys" ? !b.group : !b.text.id));
};

export async function createCourse(l: string, kind: "course" | "case", form: FormData) {
  await requireAdmin();
  const title = titleShape.parse(form.get("title"));
  const isCase = z.enum(["course", "case"]).parse(kind) === "case";
  const slug = await change(async (tx) => {
    const rows = await tx.course.findMany({ select: { slug: true, position: true } });
    const made = unique(slugify(title), new Set(rows.map((r) => r.slug)));
    const data: Course = {
      slug: made, kind, color: isCase ? "blue" : "green", cover: "=SUM(A1:A9)", title: { id: title, en: title }, summary: { id: "", en: "" }, outcomes: [],
      modules: [{ title: { id: "Mulai", en: "Start" }, free: true, lessons: [] }],
    };
    await tx.course.create({ data: { slug: made, position: Math.max(0, ...rows.map((r) => r.position + 1)), data: json(data) } });
    return made;
  });
  redirect(`/${locale(l)}/admin/${isCase ? "cases" : "courses"}/${slug}`);
}

export async function saveCourse(slug: string, input: unknown, status: string): Promise<SaveResult<Course>> {
  await requireAdmin();
  const next = statusShape.parse(status);
  const parsed = courseShape.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  if (!parsed.data.title.id) return fail("title");
  return change(async (tx) => {
    const row = await tx.course.findUnique({ where: { slug } });
    if (!row || row.status === "DELETED") return fail("gone");
    const old = row.data as unknown as Course;
    // Lesson addresses never change once made, because progress points to them.
    const given = parsed.data.modules.flatMap((m) => m.lessons.map((x) => x.slug)).filter(Boolean);
    if (new Set(given).size !== given.length) return fail("shape", "slug");
    const taken = new Set([...given, ...lessonsOf(old).map((x) => x.lesson.slug)]);
    const modules = parsed.data.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((x) => {
        const s = x.slug || unique(slugify(x.title.id), taken);
        taken.add(s);
        return { ...x, slug: s };
      }),
    }));
    const course: Course = { ...parsed.data, slug, kind: old.kind, modules };
    if (next === "PUBLISHED") {
      const list = lessonsOf(course);
      if (!list.length) return fail("empty");
      const live = new Set((await tx.exercise.findMany({ where: { status: "PUBLISHED" }, select: { id: true } })).map((e) => e.id));
      for (const { lesson } of list) {
        if (incomplete(lesson)) return fail("lesson", lesson.title.id || lesson.slug);
        if (lesson.type === "practice" && !live.has(lesson.exercise)) return fail("exercise", lesson.title.id);
      }
    }
    await tx.course.update({ where: { slug }, data: { data: json(course), status: next } });
    return { ok: true as const, data: course };
  });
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
    const blank = { id: "", en: "" };
    const data: Exercise = { id: made, fn: "=", topic: "basic", level: "easy", title: { id: title, en: title }, story: blank, task: blank, cells: {}, solution: {}, requires: [], hints: [] };
    await tx.exercise.create({ data: { id: made, position: Math.max(0, ...rows.map((r) => r.position + 1)), data: json(data) } });
    return made;
  });
  redirect(`/${locale(l)}/admin/exercises/${id}`);
}

/** Courses that would break without this exercise. */
async function usedIn(tx: Tx, id: string) {
  const rows = await tx.course.findMany({ where: { status: "PUBLISHED" } });
  return rows.map((r) => r.data as unknown as Course).filter((c) => lessonsOf(c).some((x) => x.lesson.type === "practice" && x.lesson.exercise === id)).map((c) => c.title.id).join(", ");
}

export async function saveExercise(id: string, input: unknown, status: string): Promise<SaveResult<Exercise>> {
  await requireAdmin();
  const next = statusShape.parse(status);
  const parsed = exerciseShape.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  const d = parsed.data;
  if (!d.title.id) return fail("title");
  if (next === "PUBLISHED") {
    if (!d.story.id || !d.task.id) return fail("text");
    if (!d.hints.length) return fail("hints");
    if (unfair(d).length) return fail("unfair");
  }
  return change(async (tx) => {
    const row = await tx.exercise.findUnique({ where: { id } });
    if (!row || row.status === "DELETED") return fail("gone");
    if (next === "DRAFT") {
      const used = await usedIn(tx, id);
      if (used) return fail("used", used);
    }
    const old = (row.data as unknown as Exercise).fn;
    const names = Object.values(d.solution).flatMap(functionsIn);
    // The label in lists: keep the owner's choice while it still fits.
    const fn = d.level === "case" ? "CASE" : names.includes(old) || (!names.length && ["=", "$", "&"].includes(old)) ? old : (d.requires[0] ?? names[0] ?? "=");
    const exercise: Exercise = { ...d, id, fn };
    await tx.exercise.update({ where: { id }, data: { data: json(exercise), status: next } });
    return { ok: true as const, data: exercise };
  });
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
