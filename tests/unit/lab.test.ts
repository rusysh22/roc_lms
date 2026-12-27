import { describe, expect, it } from "vitest";
import { seedCourses } from "@/content/seed";
import { shortcuts } from "@/content/shortcut-keys";
import { groupNames, hits, shortcutGroups, stepsOf } from "@/content/shortcuts";
import { lessonsOf } from "@/content/types";
import { filtered, labKeys, labReady, met, painted, pivot, readData } from "@/lib/lab";

const text = "Bulan|Kota|Omzet\nFeb|Solo|10\nJan|Kudus|30\nJan|Solo|20\nMar|Solo|10";
const d = readData(text);
const labs = seedCourses.flatMap((c) => lessonsOf(c)).flatMap(({ lesson }) => (lesson.type === "read" ? lesson.blocks.filter((b) => b.k === "lab").map((b) => [`${lesson.slug} ${b.task.id.slice(0, 40)}`, b] as const) : []));

describe("practice boards", () => {
  it("builds a cross table with totals and months in calendar order", () => {
    const p = pivot(d, { rows: "Bulan", cols: "Kota", vals: "Omzet", calc: "sum" })!;
    expect(p.rowKeys).toEqual(["Jan", "Feb", "Mar"]);
    expect(p.body).toEqual([[30, 20], [null, 10], [null, 10]]);
    expect([p.rowTotals, p.colTotals, p.grand]).toEqual([[50, 10, 10], [30, 40], 70]);
  });
  it("counts, averages, shares, and slices", () => {
    expect(pivot(d, { rows: "Kota", vals: "Omzet", calc: "average" })!.body.flat()).toEqual([30, 40 / 3]);
    expect(pivot(d, { rows: "Bulan", vals: "Kota" })!.body.flat()).toEqual([2, 1, 1]);
    expect(pivot(d, { rows: "Kota", vals: "Omzet", show: "pct" })!.body.flat()).toEqual([3 / 7, 4 / 7]);
    expect(pivot(d, { rows: "Bulan", vals: "Omzet", slicer: "Kota", pick: "Kudus" })!.grand).toBe(30);
    expect(pivot(d, { rows: "Bulan" })).toBeNull();
  });
  it("paints, ranks, sorts, and removes duplicates", () => {
    expect([...painted(d, { field: "Omzet", rule: "top", a: "2" }).cells.keys()]).toEqual(["1,2", "2,2"]);
    expect(painted(d, { field: "Omzet", rule: "gt", a: "" }).cells.size).toBe(0);
    expect(painted(d, { field: "Kota", rule: "dup", whole: "row" }).cells.size).toBe(9);
    expect(filtered(d, { sort: "Omzet", dir: "desc" })).toEqual([1, 2, 0, 3]);
    expect(filtered(d, { unique: "Bulan" })).toEqual([0, 1, 3]);
    expect(filtered(d, { field: "Omzet", op: "gt", value: "15" })).toEqual([1, 2]);
  });
  it("accepts another route to the same result, and nothing less", () => {
    const goal = { field: "Omzet", op: "gt", value: "15" };
    expect(met("filter", d, { field: "Omzet", op: "gt", value: "19" }, goal)).toBe(true);
    expect(met("filter", d, { field: "Omzet", op: "gt", value: "25" }, goal)).toBe(false);
    expect(met("pivot", d, { rows: "Kota", vals: "Omzet" }, { rows: "Kota", vals: "Omzet", chart: "bar" })).toBe(false);
  });
  it.each(labs)("%s can be solved and is not solved at the start", (_, b) => {
    expect(labReady(b)).toBe(true);
    expect(met(b.lab, readData(b.data), {}, b.goal)).toBe(false);
    expect(Object.keys(b.goal).filter((k) => !labKeys[b.lab].includes(k))).toEqual([]);
    const fields = readData(b.data).fields;
    for (const k of ["rows", "cols", "vals", "slicer", "label", "field", "sort", "unique"]) if (b.goal[k] && !(b.lab === "chart" && k === "value")) expect(fields).toContain(b.goal[k]);
  });
});

describe("shortcuts", () => {
  const press = (code: string, key: string, mods = "") => ({ code, key, ctrlKey: mods.includes("c"), shiftKey: mods.includes("s"), altKey: mods.includes("a"), metaKey: false });
  it("recognises combinations and steps", () => {
    expect(hits(["Ctrl", "Shift", "L"], press("KeyL", "L", "cs"))).toBe(true);
    expect(hits(["Ctrl", "Shift", "L"], press("KeyL", "l", "c"))).toBe(false);
    expect(hits(["Ctrl", "Shift", "4"], press("Digit4", "$", "cs"))).toBe(true);
    expect(hits(["Alt", "="], press("Equal", "=", "a"))).toBe(true);
    expect(hits(["Alt"], press("AltLeft", "Alt", "a"))).toBe(true);
    expect(hits(["H"], press("KeyH", "h"))).toBe(true);
    expect(hits(["Ctrl", "↓"], press("ArrowDown", "ArrowDown", "c"))).toBe(true);
  });
  it("lists every key once per group, with texts in both languages", () => {
    for (const g of shortcutGroups) {
      expect(groupNames[g].title.en).toBeTruthy();
      expect(new Set(shortcuts[g].map((s) => s.keys)).size).toBe(shortcuts[g].length);
      for (const s of shortcuts[g]) { expect(s.what.id && s.what.en).toBeTruthy(); expect(stepsOf(s.keys).every((x) => x.length)).toBe(true); }
    }
  });
});
