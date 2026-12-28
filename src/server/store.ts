import "server-only";
import { lessonsOf, type Course, type Exercise, type Talk } from "@/content/types";
import type { Prisma } from "@/generated/prisma/client";
import { labReady } from "@/lib/lab";
import { unfair } from "@/lib/sheet/fair";
import { functionsIn } from "@/lib/sheet/parser";
import { courseShape, exerciseShape, slugify, talkShape, unique } from "./content-schema";
import { db, type Tx } from "./db";
import type { z } from "zod";

/** `code` picks a message in src/i18n/cms.ts, `where` fills its blank. */
export type SaveResult<T = unknown> = { ok: true; data: T } | { ok: false; code: string; where?: string };
export const fail = (code: string, where?: string): SaveResult<never> => ({ ok: false, code, where });
export const issue = (e: z.ZodError) => fail("shape", e.issues[0]?.path.join(" ") ?? "");
export const json = (v: unknown) => v as Prisma.InputJsonValue;
export type Live = "DRAFT" | "PUBLISHED";

/** Runs a content change and makes every server reload its catalog. */
export function change<T>(work: (tx: Tx) => Promise<T>) {
  return db().$transaction(async (tx) => {
    // Updating the Site row first also makes content changes wait for each other.
    await tx.site.update({ where: { id: 1 }, data: { version: { increment: 1 } } });
    return work(tx);
  }, { timeout: 30_000 });
}

const incomplete = (l: ReturnType<typeof lessonsOf>[number]["lesson"]) => {
  if (!l.title.id) return true;
  if (l.type === "practice") return !l.exercise;
  if (l.type === "quiz") return !l.questions.length || l.questions.some((q) => !q.q.id || q.options.length < 2 || q.options.some((o) => !o.id) || !q.options[q.answer]);
  return !l.blocks.length || l.blocks.some((b) => (b.k === "video" ? !b.youtubeId : b.k === "sheet" ? !Object.keys(b.cells).length : b.k === "lab" ? !b.task.id || !labReady(b) : b.k === "keys" ? !b.group : !b.text.id));
};

/** Every way of saving a course ends here: the editor, the switches, and the import. */
export async function storeCourse(tx: Tx, slug: string, input: unknown, next: Live): Promise<SaveResult<Course>> {
  const parsed = courseShape.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  if (!parsed.data.title.id) return fail("title");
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
  return { ok: true, data: course };
}

export async function storeTalk(tx: Tx, slug: string, input: unknown, next: Live): Promise<SaveResult<Talk>> {
  const parsed = talkShape.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  const talk: Talk = { ...parsed.data, slug };
  if (!talk.title.id) return fail("title");
  if (next === "PUBLISHED" && !talk.start && !talk.youtubeId) return fail("talk");
  // Without a length nobody knows when a session ends. A video may leave it out.
  if (talk.start && !talk.minutes) return fail("length");
  const row = await tx.talk.findUnique({ where: { slug } });
  if (!row || row.status === "DELETED") return fail("gone");
  await tx.talk.update({ where: { slug }, data: { data: json(talk), status: next } });
  return { ok: true, data: talk };
}

/** Courses that would break without this exercise. */
export async function usedIn(tx: Tx, id: string) {
  const rows = await tx.course.findMany({ where: { status: "PUBLISHED" } });
  return rows.map((r) => r.data as unknown as Course).filter((c) => lessonsOf(c).some((x) => x.lesson.type === "practice" && x.lesson.exercise === id)).map((c) => c.title.id).join(", ");
}

export async function storeExercise(tx: Tx, id: string, input: unknown, next: Live): Promise<SaveResult<Exercise>> {
  const parsed = exerciseShape.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  const d = parsed.data;
  if (!d.title.id) return fail("title");
  if (next === "PUBLISHED") {
    if (!d.story.id || !d.task.id) return fail("text");
    if (!d.hints.length) return fail("hints");
    if (unfair(d).length) return fail("unfair");
  }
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
  return { ok: true, data: exercise };
}

/** Empty drafts to start from. */
export const blankCourse = (slug: string, kind: Course["kind"], title: string, start = true): Course => ({
  slug, kind, color: kind === "case" ? "blue" : "green", cover: "=SUM(A1:A9)", title: { id: title, en: title }, summary: { id: "", en: "" }, outcomes: [],
  modules: start ? [{ title: { id: "Mulai", en: "Start" }, free: true, lessons: [] }] : [],
});
export function blankExercise(id: string, title: string): Exercise {
  const blank = { id: "", en: "" };
  return { id, fn: "=", topic: "basic", level: "easy", title: { id: title, en: title }, story: blank, task: blank, cells: {}, solution: {}, requires: [], hints: [] };
}
