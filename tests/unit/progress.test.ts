import { describe, expect, it } from "vitest";
import { baseCourses as courses } from "@/content/courses";
import { lessonKey } from "@/content/types";
import { jakartaDay, levelFor, practicePoints, streaks } from "@/lib/progress";
import { canSeeSolution, lessonGate } from "@/server/access";

describe("progress", () => {
  it("finds the level", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, remaining: 100, ratio: 0 });
    expect(levelFor(99).level).toBe(1);
    expect(levelFor(100).level).toBe(2);
    expect(levelFor(450)).toMatchObject({ level: 3, next: 600, ratio: 0.5 });
  });
  it("counts streaks and forgives today", () => {
    const days = ["2026-12-20", "2026-12-24", "2026-12-25", "2026-12-26"];
    expect(streaks(days, "2026-12-27")).toEqual({ current: 3, longest: 3 });
    expect(streaks(days, "2026-12-28").current).toBe(0);
    expect(streaks([], "2026-12-28")).toEqual({ current: 0, longest: 0 });
  });
  it("uses the Jakarta calendar", () => {
    expect(jakartaDay(new Date("2026-12-26T17:00:00Z"))).toBe("2026-12-27");
    expect(jakartaDay(new Date("2026-12-26T16:59:00Z"))).toBe("2026-12-26");
  });
  it("prices hints and solutions", () => {
    expect(practicePoints(10, 0, false)).toBe(10);
    expect(practicePoints(10, 2, false)).toBe(6);
    expect(practicePoints(10, 9, false)).toBe(5);
    expect(practicePoints(10, 0, true)).toBe(0);
  });
});

describe("locks", () => {
  const course = courses[0];
  const free = { premiumAt: null };
  const paid = { premiumAt: new Date() };
  const [a, b] = course.modules[0].lessons;
  const later = course.modules[1].lessons[0];
  it("orders lessons and guards paid modules", () => {
    expect(lessonGate(null, course, a.slug, new Set())).toMatchObject({ why: "sign-in" });
    expect(lessonGate(free, course, a.slug, new Set())).toEqual({ open: true });
    expect(lessonGate(free, course, b.slug, new Set())).toMatchObject({ why: "order", first: a.slug });
    expect(lessonGate(free, course, b.slug, new Set([lessonKey(course.slug, a.slug)]))).toEqual({ open: true });
    expect(lessonGate(free, course, later.slug, new Set())).toMatchObject({ why: "premium" });
    expect(lessonGate(paid, course, later.slug, new Set())).toMatchObject({ why: "order" });
  });
  it("opens solutions after solving or three tries", () => {
    expect(canSeeSolution(null)).toBe(false);
    expect(canSeeSolution({ attempts: 2, solvedAt: null })).toBe(false);
    expect(canSeeSolution({ attempts: 3, solvedAt: null })).toBe(true);
    expect(canSeeSolution({ attempts: 1, solvedAt: new Date() })).toBe(true);
  });
});
