import { lessonKey, lessonsOf, type Course, type Exercise } from "@/content/types";
import { shortcuts } from "@/content/shortcut-keys";
import { shortcutGroups, type ShortcutGroup, type ShortcutRow } from "@/content/shortcuts";
import { hasAccess, type Access } from "@/lib/billing";
import { functionsIn } from "@/lib/sheet/parser";

/** Admins open everything, so they can preview what they write. */
type Buyer = (NonNullable<Access> & { role?: string }) | null;

export const canPractice = (user: Buyer, ex: Exercise) =>
  Boolean(ex.free || hasAccess(user) || user?.role === "ADMIN");

/** Full access, or the owner looking at their own site. */
export const isFull = (user: Buyer) => hasAccess(user) || user?.role === "ADMIN";

/** Shortcuts per group that everyone may try. */
export const FREE_KEYS = 3;
export const shortcutRows = (user: Buyer) =>
  Object.fromEntries(shortcutGroups.map((g) => [g, shortcuts[g].map((x, i) => (isFull(user) || i < FREE_KEYS ? x : { ...x, keys: null }))])) as Record<ShortcutGroup, ShortcutRow[]>;

const basics = ["SUM", "AVERAGE", "MIN", "MAX", "COUNT", "IF", "ROUND", "TODAY"];
/** Pages of the formula guide open to this person: the basics, and whatever a free exercise needs. */
export function openFunctions(user: Buyer, exercises: Exercise[]) {
  if (isFull(user)) return { has: () => true };
  return new Set([...basics, ...exercises.filter((e) => e.free).flatMap((e) => [...e.requires, ...Object.values(e.solution).flatMap(functionsIn)])]);
}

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
  if (!list[at].module.free && !hasAccess(user)) return { open: false, why: "premium" };
  if (done.has(lessonKey(course.slug, slug))) return { open: true };
  const first = list.find((x) => !done.has(lessonKey(course.slug, x.lesson.slug)))!;
  return first.lesson.slug === slug
    ? { open: true }
    : { open: false, why: "order", first: first.lesson.slug };
}
export const SOLUTION_ATTEMPTS = 3;
export const canSeeSolution = (p: { attempts: number; solvedAt: Date | null } | null) =>
  Boolean(p && (p.solvedAt || p.attempts >= SOLUTION_ATTEMPTS));
