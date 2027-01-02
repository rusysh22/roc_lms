"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { refresh } from "next/cache";
import { z } from "zod";
import { lessonKey, lessonsOf, levelPoints, locales } from "@/content/types";
import { aboutOf, aboutShape, joinAbout } from "@/content/about";
import { gearLevel, ninjaOf, packNinja, parseNinja } from "@/content/ninja";
import { billingOf, cleanKey, hasAccess } from "@/lib/billing";
import { certNo, certNumberIn, isCertNo } from "@/lib/certificate";
import { levelFor, practicePoints } from "@/lib/progress";
import { formatDay } from "@/lib/day";
import { grade } from "@/lib/sheet/grade";
import { MAX_ROWS } from "@/lib/sheet/parser";
import { canPractice, canSeeSolution, lessonGate } from "./access";
import { auth } from "./auth";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { note } from "./guard";
import { connect, recheck } from "./license";
import { mailInvoice } from "./invoice";
import { openOrder } from "./orders";
import { issueCertificates, reward, snapshot, snapshotOf } from "./progress";
import { tried } from "./pulse";
import { getUser } from "./user";

const localeSchema = z.enum(locales);
const answerSchema = z
  .record(
    z.string().regex(/^[A-Z][1-9]\d{0,2}$/).refine((a) => Number(a.slice(1)) <= MAX_ROWS),
    z.string().max(400),
  )
  .refine((cells) => Object.keys(cells).length <= 150);

export async function checkAnswer(exerciseId: string, input: unknown) {
  const [catalog, user] = [await getCatalog(), await getUser()];
  const ex = catalog.exercise(exerciseId, user);
  const answer = answerSchema.safeParse(input);
  if (!ex || !answer.success) return { status: "invalid" as const };
  if (!canPractice(user, ex)) return { status: "locked" as const };
  const result = grade(ex, answer.data);
  if (!user) {
    const from = await headers();
    after(() => tried(from));
    return { status: "graded" as const, result, reward: null, attempts: 0, saved: false };
  }

  const where = { userId_exerciseId: { userId: user.id, exerciseId } };
  const { gained, attempts } = await db().$transaction(async (tx) => {
    // The upsert locks this row, so double clicks are handled one at a time.
    const row = await tx.practiceProgress.upsert({
      where,
      create: { userId: user.id, exerciseId, attempts: 1, answer: answer.data },
      update: { attempts: { increment: 1 }, answer: answer.data },
    });
    if (!result.ok) return { gained: null, attempts: row.attempts };
    if (!row.solvedAt) await tx.practiceProgress.update({ where, data: { solvedAt: new Date() } });
    const points = practicePoints(levelPoints[ex.level], row.hintsOpened, row.solutionSeen);
    return { gained: await reward(tx, catalog, user, `practice:${exerciseId}`, points), attempts: row.attempts };
  });
  return { status: "graded" as const, result, reward: gained, attempts, saved: true };
}

export async function openHint(exerciseId: string, index: number) {
  const user = await getUser();
  const ex = (await getCatalog()).exercise(exerciseId, user);
  if (!ex || !canPractice(user, ex) || !Number.isInteger(index) || !ex.hints[index]) return null;
  if (user) {
    const key = { userId: user.id, exerciseId };
    await db().practiceProgress.createMany({ data: [key], skipDuplicates: true });
    // Counts upwards only, and hints cannot be skipped.
    const moved = await db().practiceProgress.updateMany({
      where: { ...key, hintsOpened: index },
      data: { hintsOpened: index + 1 },
    });
    if (!moved.count) {
      const row = await db().practiceProgress.findUnique({ where: { userId_exerciseId: key } });
      if (!row || row.hintsOpened < index) return null;
    }
  }
  return ex.hints[index];
}

export async function openSolution(exerciseId: string) {
  const user = await getUser();
  const ex = (await getCatalog()).exercise(exerciseId, user);
  if (!ex || !user || !canPractice(user, ex)) return null;
  const where = { userId_exerciseId: { userId: user.id, exerciseId } };
  const row = await db().practiceProgress.findUnique({ where });
  if (!canSeeSolution(row)) return null;
  if (!row!.solvedAt) await db().practiceProgress.update({ where, data: { solutionSeen: true } });
  return ex.solution;
}

async function openLesson(courseSlug: string, slug: string) {
  const user = await getUser();
  const course = (await getCatalog()).course(courseSlug, user);
  const found = course && lessonsOf(course).find((x) => x.lesson.slug === slug);
  if (!course || !found || !user) return null;
  const { done } = await snapshot(user.id);
  if (!lessonGate(user, course, slug, done).open) return null;
  return { user, lesson: found.lesson, key: lessonKey(courseSlug, slug) };
}
async function finishLesson(user: { id: string; name: string }, key: string, points: number) {
  const catalog = await getCatalog();
  return db().$transaction(async (tx) => {
    await tx.lessonProgress.createMany({ data: [{ userId: user.id, lessonKey: key }], skipDuplicates: true });
    return reward(tx, catalog, user, `lesson:${key}`, points);
  });
}

export async function completeReading(courseSlug: string, slug: string) {
  const open = await openLesson(courseSlug, slug);
  if (open?.lesson.type !== "read") return null;
  return finishLesson(open.user, open.key, 5);
}

export async function checkQuiz(courseSlug: string, slug: string, answers: number[]) {
  const open = await openLesson(courseSlug, slug);
  if (open?.lesson.type !== "quiz" || !Array.isArray(answers)) return null;
  const marks = open.lesson.questions.map((q, i) => ({
    ok: q.answer === answers[i],
    // Explain only what was answered correctly, so a retry still teaches.
    why: q.answer === answers[i] ? q.why : null,
  }));
  const passed = marks.every((m) => m.ok);
  return { marks, reward: passed ? await finishLesson(open.user, open.key, 10) : null };
}

/** Issues what was already reached, for example before a new certificate was added. New milestones are issued by reward(). */
export async function claimCertificates() {
  const user = await getUser();
  if (!user) return [];
  const catalog = await getCatalog();
  const codes = await db().$transaction(async (tx) => issueCertificates(tx, catalog, user, await snapshotOf(user.id, catalog, tx)));
  refresh();
  return codes;
}

/** For people who hold a paper certificate. A number alone is easy to guess, so it only works together with the name. */
export async function findCertificate(text: string, name: string) {
  const [q, who] = [z.string().max(300).parse(text).trim(), z.string().max(120).parse(name)];
  const same = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const number = isCertNo(q) ? certNumberIn(q) : null;
  const look = async () => {
    if (number !== null) {
      const cert = await db().certificate.findUnique({ where: { number } });
      return cert && certNo(cert) === q.toUpperCase().replaceAll("-", "/") && same(cert.name) === same(who) ? cert.code : null;
    }
    const code = (/\/certificate\/([\w-]+)/.exec(q)?.[1] ?? q).toUpperCase();
    return (await db().certificate.findUnique({ where: { code }, select: { code: true } }))?.code ?? null;
  };
  const found = await look();
  // One miss is a typing mistake. Many from one place is someone guessing numbers.
  if (!found) { const from = await headers(); after(() => note("cert", from)); }
  return found;
}

export async function chooseStart(locale: string, courseSlug: string) {
  const l = localeSchema.parse(locale);
  const user = await getUser();
  const course = (await getCatalog()).course(courseSlug, user);
  if (!user || !course) redirect(`/${l}/sign-in`);
  await db().user.update({ where: { id: user.id }, data: { startCourse: courseSlug } });
  redirect(`/${l}/learn/${courseSlug}`);
}

const profileShape = z.object({ name: z.string().trim().min(2).max(60), board: z.boolean(), festive: z.boolean(), avatar: z.string().max(80) }).partial();
/** Each tab of the settings sends its own part. */
export async function saveProfile(input: z.input<typeof profileShape>) {
  const user = await getUser();
  const form = profileShape.safeParse(input);
  if (!user || !form.success) return { ok: false };
  const { name, board, festive, avatar } = form.data;
  const look = avatar === undefined ? null : parseNinja(avatar);
  if (avatar !== undefined && !look) return { ok: false };
  // Gear is a reward, so the level is checked here as well.
  if (look && user.role !== "ADMIN" && gearLevel[look.gear] > levelFor((await snapshot(user.id)).points).level) return { ok: false };
  await db().user.update({ where: { id: user.id }, data: { name, showOnLeaderboard: board, festive, avatar: look ? packNinja(look) : undefined } });
  refresh();
  return { ok: true };
}

/** Optional answers about the learner. Only what was sent changes. */
export async function saveAbout(input: unknown) {
  const user = await getUser();
  const form = aboutShape.safeParse(input);
  if (!user || !form.success) return { ok: false };
  await db().user.update({ where: { id: user.id }, data: { about: joinAbout(aboutOf(user.about), form.data) } });
  return { ok: true };
}

/** The seasonal menu, on or off. Visitors keep their choice in a cookie. */
export async function setFestive(on: boolean) {
  const festive = z.boolean().parse(on);
  const user = await getUser();
  if (user) await db().user.update({ where: { id: user.id }, data: { festive } });
  else (await cookies()).set("eh_season", festive ? "on" : "off", { path: "/", maxAge: 31536000, sameSite: "lax" });
  refresh();
}

/** What anyone may see about a learner who appears on the leaderboard. */
export async function ninjaCard(id: string, locale: string) {
  const l = localeSchema.parse(locale);
  const viewer = await getUser();
  const user = await db().user.findUnique({ where: { id: z.string().max(80).parse(id) }, include: { _count: { select: { badges: true } } } });
  const mine = viewer?.id === user?.id;
  if (!user || !(mine || user.showOnLeaderboard || viewer?.role === "ADMIN")) return null;
  const s = await snapshot(user.id);
  const { level, ratio } = levelFor(s.points);
  return { name: user.name, look: ninjaOf(user), level, ratio, points: s.points, solved: s.solved.size, badges: user._count.badges, streak: s.streak.current, since: formatDay(user.createdAt, l), mine };
}

export async function signOut(locale: string) {
  await auth().api.signOut({ headers: await headers() });
  redirect(`/${localeSchema.parse(locale)}`);
}

export async function createOrder(locale: string) {
  const l = localeSchema.parse(locale);
  const user = await getUser();
  if (!user) redirect(`/${l}/sign-up?next=${encodeURIComponent(`/${l}/pricing`)}`);
  if (hasAccess(user) && (!user.premiumUntil || user.byLicense)) redirect(`/${l}/dashboard`);
  const { site } = await getCatalog();
  const { provider, period } = billingOf(site);
  if (provider === "berlanggan") redirect(`/${l}/pricing`);
  const { id, fresh } = await db().$transaction(async (tx) => {
    // Lock the buyer so two clicks cannot create two pending orders.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
    const waiting = await tx.order.findFirst({ where: { userId: user.id, status: "PENDING" } });
    return waiting ? { id: waiting.id, fresh: false } : { id: (await openOrder(tx, user, { amount: site.price, period, locale: l })).id, fresh: true };
  });
  if (fresh) mailInvoice(id);
  redirect(`/${l}/orders/${id}`);
}

/** Five keys in ten minutes, so nobody can guess keys or use up our quota at Berlanggan. */
async function mayTry(userId: string) {
  const key = `license:${userId}`;
  const now = Date.now();
  const [row] = await db().$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" (id, key, count, "lastRequest") VALUES (${key}, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN "RateLimit"."lastRequest" < ${now - 600_000} THEN 1 ELSE "RateLimit".count + 1 END,
      "lastRequest" = CASE WHEN "RateLimit"."lastRequest" < ${now - 600_000} THEN ${now} ELSE "RateLimit"."lastRequest" END
    RETURNING count`;
  return row.count <= 5;
}
/** Returns the status from Berlanggan, or why it could not be asked. */
export async function enterLicense(input: string) {
  const user = await getUser();
  const key = cleanKey(z.string().max(60).parse(input));
  if (!user) return "offline";
  if (!key) return "invalid";
  if (!(await mayTry(user.id))) return "rate_limited";
  const status = (await connect(user.id, key)) ?? "offline";
  refresh();
  return status;
}
export async function checkLicense() {
  const user = await getUser();
  if (!user?.license) return "offline";
  if (!(await mayTry(user.id))) return "rate_limited";
  const ok = await recheck(user.license);
  refresh();
  return ok ? (await db().license.findUnique({ where: { userId: user.id } }))!.status : "offline";
}
