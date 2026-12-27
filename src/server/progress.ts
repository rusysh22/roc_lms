import "server-only";
import { randomInt } from "node:crypto";
import { badges, type Metric } from "@/content/badges";
import { crestId, crestOf, type Crest } from "@/content/crests";
import { cache } from "react";
import { lessonKey, lessonsOf } from "@/content/types";
import { jakartaDay, levelFor, streaks } from "@/lib/progress";
import { getCatalog, type Catalog } from "./catalog";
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

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newCode = (length: number) =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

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
  const certificates: string[] = [];
  for (const courseSlug of before.finished) {
    gained += await give(`course:${courseSlug}`, 100);
    if (catalog.course(courseSlug)?.kind !== "course") continue;
    const code = newCode(10);
    const made = await tx.certificate.createMany({
      data: [{ code, userId, courseSlug, name: user.name }],
      skipDuplicates: true,
    });
    if (made.count) certificates.push(code);
  }
  const now = before.finished.length ? await snapshotOf(userId, catalog, tx) : before;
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
