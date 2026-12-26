import { describe, expect, it } from "vitest";
import { demos } from "@/content/demos";
import { defaultNinja, packNinja, parseNinja, rankAt } from "@/content/ninja";
import { grade } from "@/lib/sheet/grade";

describe("ninja", () => {
  it("survives being stored and refuses anything else", () => {
    const look = defaultNinja("someone");
    expect(parseNinja(packNinja(look))).toEqual(look);
    expect(defaultNinja("someone")).toEqual(look);
    for (const bad of [null, "", "ink", "ink.green.calm.fx.tan.forest.laser", `${packNinja(look)}.x`]) expect(parseNinja(bad)).toBeNull();
  });
  it("ranks rise with the level", () => expect([1, 2, 3, 4, 99].map(rankAt)).toEqual([0, 1, 1, 2, 5]));
});
describe("landing questions", () => {
  it.each(demos.map((d) => [d.title.id, d] as const))("%s has exactly one right answer", (_, d) => {
    const right = d.options.map((o) => grade({ cells: d.cells, solution: { [d.target]: d.options[d.answer] }, requires: d.requires, vary: d.vary }, { [d.target]: o }).ok);
    expect(right).toEqual(d.options.map((_o, i) => i === d.answer));
  });
});
