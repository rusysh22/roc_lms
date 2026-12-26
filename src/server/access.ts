import { lessonKey, lessonsOf, type Course, type Exercise } from "@/content/types";

/** Admins open everything, so they can preview what they write. */
type Buyer = { premiumAt: Date | null; role?: string } | null;

export const canPractice = (user: Buyer, ex: Exercise) =>
  Boolean(ex.free || user?.premiumAt || user?.role === "ADMIN");

export type LessonGate =
  | { open: true }
  | { open: false; why: "sign-in" | "premium" }
  | { open: false; why: "order"; first: string };

/** Lessons open one after another. Finished lessons always stay open. */
export function lessonGate(user: Buyer, course: Course, slug: string, done: Set<string>): LessonGate {
  if (!user) return { open: false, why: "sign-in" };
  if (user.role === "ADMIN") return { open: true };
  const list = lessonsOf(course);
  const at = list.findIndex((x) => x.lesson.slug === slug);
  if (!list[at].module.free && !user.premiumAt) return { open: false, why: "premium" };
  if (done.has(lessonKey(course.slug, slug))) return { open: true };
  const first = list.find((x) => !done.has(lessonKey(course.slug, x.lesson.slug)))!;
  return first.lesson.slug === slug
    ? { open: true }
    : { open: false, why: "order", first: first.lesson.slug };
}
export const SOLUTION_ATTEMPTS = 3;
export const canSeeSolution = (p: { attempts: number; solvedAt: Date | null } | null) =>
  Boolean(p && (p.solvedAt || p.attempts >= SOLUTION_ATTEMPTS));
