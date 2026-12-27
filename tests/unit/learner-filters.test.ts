import { describe, expect, it } from "vitest";
import { filterQuery, nextSort, readFilters } from "@/lib/learner-filters";

describe("learner filters", () => {
  it("fall back to the starting view for anything odd in the address", () => {
    const start = readFilters({});
    expect(readFilters({ q: ["a", "b"], status: "x", activity: "", sort: "email", dir: "up", page: "-2", size: "9999" })).toEqual(start);
    expect(filterQuery(start)).toBe("");
  });
  it("survive the address", () => {
    const f = readFilters({ q: "a & b", status: "free", activity: "idle", sort: "points", dir: "asc", page: "3", size: "100" });
    expect(readFilters(Object.fromEntries(new URLSearchParams(filterQuery(f))))).toEqual(f);
  });
  it("sort: second click turns it around, page starts over", () => {
    const f = readFilters({ page: "4" });
    expect(nextSort(f, "name")).toEqual({ sort: "name", dir: "asc", page: 1 });
    expect(nextSort(f, "joined")).toEqual({ sort: "joined", dir: "asc", page: 1 });
  });
});
