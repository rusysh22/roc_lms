import { describe, expect, it } from "vitest";
import { seedCourses as courses, seedExercises as exercises } from "@/content/seed";
import { lessonsOf } from "@/content/types";
import { functionDocs } from "@/content/functions";
import { syntax } from "@/content/syntax";
import { ALL_FUNCTIONS, isErr } from "@/lib/sheet/functions";
import { evaluateSheet } from "@/lib/sheet/engine";
import { unfair } from "@/lib/sheet/fair";
import { grade } from "@/lib/sheet/grade";

const exerciseById = new Map(exercises.map((e) => [e.id, e]));

describe("exercises", () => {
  it("have unique ids", () => expect(exerciseById.size).toBe(exercises.length));
  it.each(exercises.map((e) => [e.id, e] as const))("%s is solvable and fair", (_, ex) => {
    expect(unfair(ex)).toEqual([]);
    const right = grade(ex, ex.solution);
    expect(right).toMatchObject({ ok: true, missing: [] });
    expect(right.cells.filter((c) => isErr(c.expected))).toEqual([]);
    // Typed results never pass, not even hidden behind a cell reference.
    for (const cell of right.cells) {
      const v = cell.expected;
      const typed = typeof v === "string" ? `"${v}"` : String(v);
      const fake = grade(ex, { ...ex.solution, [cell.cell]: `=IF(A1=A1,${typed},0)` });
      if (Object.keys(ex.solution).length === 1) expect(fake.ok).toBe(false);
    }
    const allTyped = Object.fromEntries(
      right.cells.map((c) => [c.cell, `=IF(A1=A1,${typeof c.expected === "string" ? `"${c.expected}"` : c.expected},0)`]),
    );
    expect(grade(ex, allTyped).cells.some((c) => c.reason === "static")).toBe(true);
    for (const target of Object.keys(ex.solution)) expect(ex.cells[target]).toBeUndefined();
  });
});

describe("courses", () => {
  const all = courses.flatMap((c) => lessonsOf(c).map((x) => ({ ...x, course: c })));
  it("have unique lesson slugs per course", () => {
    for (const c of courses) {
      const slugs = lessonsOf(c).map((l) => l.lesson.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      expect(c.modules[0].free).toBe(true);
    }
  });
  it("link to real exercises, and every example works", () => {
    for (const { lesson } of all) {
      if (lesson.type === "practice") {
        expect(exerciseById.get(lesson.exercise), lesson.slug).toBeDefined();
      }
      if (lesson.type === "quiz")
        for (const q of lesson.questions) expect(q.options[q.answer]).toBeDefined();
      if (lesson.type === "read")
        for (const b of lesson.blocks)
          if (b.k === "sheet") {
            const get = evaluateSheet(b.cells);
            for (const id of Object.keys(b.cells)) expect(isErr(get(id)), `${lesson.slug} ${id}`).toBe(false);
          }
    }
  });
});

describe("function reference", () => {
  it("covers every function the engine supports", () => {
    expect(functionDocs.map((f) => f.name).sort()).toEqual(ALL_FUNCTIONS);
    expect(Object.keys(syntax).sort()).toEqual(ALL_FUNCTIONS);
  });
  it.each(functionDocs.map((f) => [f.name, f] as const))("%s example works", (_, f) => {
    const v = evaluateSheet(f.cells)(f.result);
    expect(v).not.toBeNull();
    expect(isErr(v)).toBe(false);
  });
});
