import { describe, expect, it, vi } from "vitest";
import { crestOf } from "@/content/crests";
import { seedCourses, seedExercises } from "@/content/seed";
import { choices, examples, prompts, steps } from "@/content/data-guide";
import { unfair } from "@/lib/sheet/fair";
import { readCells } from "@/lib/sheet-text";
import { books, courseRows, exerciseRow, readCourse, readExercise } from "@/lib/workbook";
import { courseShape, exerciseShape } from "@/server/content-schema";
import { readBook, writeBook } from "@/server/workbook";

vi.mock("server-only", () => ({}));
describe("workbook", () => {
  it("brings every exercise back unchanged", () => {
    for (const e of seedExercises) expect(exerciseShape.parse(readExercise(exerciseRow(e))), e.id).toEqual(exerciseShape.parse({ ...e, free: e.free || undefined }));
  });
  it("brings every course and case back unchanged", () => {
    for (const x of seedCourses) {
      const sheets = courseRows(x);
      expect(courseShape.parse(readCourse(sheets.Kursus[0], sheets)), x.slug).toEqual(courseShape.parse({ ...x, badge: crestOf(x) }));
    }
  });
  it("only writes columns that the guide explains", () => {
    const x = courseRows(seedCourses[0]);
    for (const [name, rows] of Object.entries({ ...x, Soal: [exerciseRow(seedExercises[0])] })) {
      const known = (name === "Soal" ? books.exercises : books.courses)[name].map((c) => c.key);
      for (const r of rows) expect(Object.keys(r).filter((k) => !known.includes(k))).toEqual([]);
    }
  });
  it("keeps lessons that the file does not mention", () => {
    const x = seedCourses[0];
    const { Kursus, Pelajaran } = courseRows(x);
    expect(readCourse(Kursus[0], { Kursus }, x).modules).toEqual(x.modules);
    expect(readCourse(Kursus[0], { Kursus, Pelajaran }, x).modules.flatMap((m) => m.lessons)).toEqual(x.modules.flatMap((m) => m.lessons));
  });
  it("names the line it cannot read", () => {
    expect(readCells("b2: 5\nB3 7")).toEqual({ map: { B2: "5" }, bad: "B3 7" });
    expect(() => readExercise({ ...exerciseRow(seedExercises[0]), topik: "magic" })).toThrow('topik "magic"');
  });
  it("survives a trip through a real xlsx file", async () => {
    const parts = seedCourses.map(courseRows);
    const sheets = Object.fromEntries(Object.keys(books.courses).map((n) => [n, parts.flatMap((p) => p[n])]));
    const file = await writeBook("courses", sheets, "id", [{ id: "a", title: "A" }]);
    const back = await readBook("courses", new Uint8Array(file).buffer);
    if (!back.ok) throw new Error(back.code);
    for (const [i, x] of seedCourses.entries()) expect(courseShape.parse(readCourse(back.sheets.Kursus[i], back.sheets)), x.slug).toEqual(courseShape.parse({ ...x, badge: crestOf(x) }));
    const bank = await readBook("exercises", new Uint8Array(await writeBook("exercises", { Soal: seedExercises.map(exerciseRow) }, "en")).buffer);
    if (!bank.ok) throw new Error(bank.code);
    for (const [i, e] of seedExercises.entries()) expect(exerciseShape.parse(readExercise(bank.sheets.Soal[i])), e.id).toEqual(exerciseShape.parse({ ...e, free: e.free || undefined }));
  }, 30_000);
  it("refuses other files with a reason", async () => {
    expect(await readBook("courses", new TextEncoder().encode("hello").buffer as ArrayBuffer)).toMatchObject({ ok: false, code: "file" });
    expect(await readBook("courses", new Uint8Array(await writeBook("exercises", {}, "id")).buffer)).toMatchObject({ code: "sheet", where: "Kursus" });
    expect(await readBook("exercises", new Uint8Array(await writeBook("exercises", {}, "id")).buffer)).toMatchObject({ code: "nothing" });
  });
  it("shows examples that would really work", () => {
    const e = exerciseShape.parse(readExercise(examples.exercises!.Soal[0]));
    expect(unfair(e)).toEqual([]);
    const sheets = examples.courses!;
    expect(courseShape.parse(readCourse(sheets.Kursus[0], sheets)).modules[0].lessons).toHaveLength(2);
  });
  it("writes the guide by the copy rules, with a meaning for every value", () => {
    const texts = [...Object.values(books).flatMap((b) => Object.values(b).flat().map((c) => c.note)), ...Object.values(steps).flat(), ...Object.values(prompts)].flatMap((l) => [l.id, l.en]);
    expect(texts.filter((s) => !s || /[\u2013\u2014\u00b7\u2022;]|--/.test(s))).toEqual([]);
    for (const l of ["id", "en"] as const) for (const k of ["exercises", "courses", "learners", "orders"] as const) expect(choices(k, l, []).filter(([col, , name]) => !name && col !== "fungsi_wajib")).toEqual([]);
  });
});
