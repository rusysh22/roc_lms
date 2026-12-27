import "server-only";
import { randomInt } from "node:crypto";
import { badges, type Metric } from "@/content/badges";
import { crestId, crestOf, type Crest } from "@/content/crests";
import { cache } from "react";
import { lessonKey, lessonsOf } from "@/content/types";
import { jakartaDay, levelFor, streaks } from "@/lib/progress";
import type { CertData } from "@/lib/certificate";
import type { Prisma } from "@/generated/prisma/client";
import { programKey } from "@/content/certificates";
import { reached, stepsOf } from "@/lib/certificate";
import { getCatalog, type Catalog } from "./catalog";
import { dataOfCourse, dataOfProgram } from "./cert-data";
import { db, type Tx } from "./db";

type Reader = Pick<Tx, "lessonProgress" | "practiceProgress" | "pointEntry" | "activityDay">;

/** Everything a learner has done, derived from the stored facts. */
export async function snapshotOf(userId: string, catalog: Catalog, reader: Reader) {
  // Sequential on purpose: this also runs inside a transaction.
  const lessons = await reader.lessonProgress.findMany({ where: { userId } });
  const practices = await reader.practiceProgress.findMany({ where: { userId } });
  const points = (await reader.pointEntry.aggregate({ where: { userId }, _sum: { points: true } }))._sum.points ?? 0;
  const activity = await reader.activityDay.findMany({ where: { userId } });

  const solved = new Set(practices.filter((p) => p.solvedAt).map((p) => p.exerciseId));
  const done = new Set(lessons.map((l) => l.lessonKey));
  const finished: string[] = [];
  for (const course of catalog.all) {
    const list = lessonsOf(course);
    for (const { lesson } of list)
      if (lesson.type === "practice" && solved.has(lesson.exercise))
        done.add(lessonKey(course.slug, lesson.slug));
    if (list.length && list.every((x) => done.has(lessonKey(course.slug, x.lesson.slug)))) finished.push(course.slug);
  }
  const days = new Map(activity.map((a) => [a.day, a.count]));
  const streak = streaks(days.keys(), jakartaDay());
  const metrics: Record<Metric, number> = {
    solved: solved.size,
    cases: [...solved].filter((id) => catalog.anyExercise(id)?.level === "case").length,
    lessons: done.size,
    courses: finished.filter((slug) => catalog.course(slug)?.kind === "course").length,
    studies: finished.filter((slug) => catalog.course(slug)?.kind === "case").length,
    streak: streak.longest,
    level: levelFor(points).level,
  };
  return { points, solved, done, finished, days, streak, metrics, practices };
}
export type Snapshot = Awaited<ReturnType<typeof snapshotOf>>;
/** Shared by the shell and the page within one request. */
export const snapshot = cache(async (userId: string) => snapshotOf(userId, await getCatalog(), db()));

export type Reward = {
  points: number;
  total: number;
  levelUp: number | null;
  badges: string[];
  /** Course badges won just now. */
  crests: Crest[];
  certificates: string[];
};

const json = (v: unknown) => v as Prisma.InputJsonValue;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newCode = (length: number) =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** Every certificate this learner has reached and does not hold yet. Returns the new codes. */
export async function issueCertificates(tx: Tx, catalog: Catalog, user: { id: string; name: string }, s: Snapshot) {
  const due = new Map<string, CertData>();
  for (const slug of s.finished) {
    const course = catalog.course(slug);
    if (course?.kind === "course") due.set(slug, dataOfCourse(course, catalog.signer));
  }
  for (const p of catalog.programs) if (p.on && reached(stepsOf(p, s, catalog.all))) due.set(programKey(p.id), dataOfProgram(p, catalog, s));
  if (!due.size) return [];
  // Asked first, because a refused insert would still use up a number.
  const held = await tx.certificate.findMany({ where: { userId: user.id, courseSlug: { in: [...due.keys()] } }, select: { courseSlug: true } });
  for (const x of held) due.delete(x.courseSlug);
  const codes: string[] = [];
  for (const [courseSlug, data] of due) {
    const code = newCode(10);
    const made = await tx.certificate.createMany({ data: [{ code, userId: user.id, courseSlug, name: user.name, data: json(data) }], skipDuplicates: true });
    if (made.count) codes.push(code);
  }
  return codes;
}

/**
 * Records one finished activity. Call inside a transaction, after saving the
 * progress row. Repeating it is safe: every award has a unique key.
 */
export async function reward(tx: Tx, catalog: Catalog, user: { id: string; name: string }, key: string, points: number): Promise<Reward> {
  const userId = user.id;
  const today = jakartaDay();
  const give = async (sourceKey: string, amount: number) =>
    (await tx.pointEntry.createMany({ data: [{ userId, sourceKey, points: amount }], skipDuplicates: true })).count * amount;

  const fresh = await tx.pointEntry.createMany({ data: [{ userId, sourceKey: key, points }], skipDuplicates: true });
  let gained = fresh.count * points;
  if (fresh.count) {
    await tx.activityDay.upsert({
      where: { userId_day: { userId, day: today } },
      create: { userId, day: today },
      update: { count: { increment: 1 } },
    });
    gained += await give(`daily:${today}`, 5);
  }
  const before = await snapshotOf(userId, catalog, tx);
  for (const courseSlug of before.finished) {
    gained += await give(`course:${courseSlug}`, 100);
  }
  const now = before.finished.length ? await snapshotOf(userId, catalog, tx) : before;
  const certificates = await issueCertificates(tx, catalog, user, now);
  const earned = badges.filter((b) => now.metrics[b.metric] >= b.goal);
  const fresher = await tx.userBadge.createManyAndReturn({
    data: [...earned.map((b) => b.id), ...now.finished.map(crestId)].map((badgeId) => ({ userId, badgeId })),
    skipDuplicates: true,
  });
  const level = levelFor(now.points).level;
  return {
    points: gained,
    total: now.points,
    levelUp: level > levelFor(now.points - gained).level ? level : null,
    badges: fresher.map((b) => b.badgeId).filter((id) => !id.startsWith("course:")),
    crests: catalog.all.filter((c) => fresher.some((b) => b.badgeId === crestId(c.slug))).map(crestOf),
    certificates,
  };
}
