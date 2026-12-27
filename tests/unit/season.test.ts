import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { festiveOn, inSeason, looks, nextRun, seasonOf, seasons } from "@/content/seasons";

const auto = seasonOf({});
const css = readFileSync("src/app/globals.css", "utf8");
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("sidebar seasons", () => {
  it("follows the calendar, also for moving holidays", () => {
    const on = (day: string) => festiveOn(auto, day)?.look;
    expect(on("2026-12-25")).toBe("christmas");
    expect(on("2026-12-31")).toBe("newyear");
    expect(on("2027-01-03")).toBe("newyear");
    expect(on("2027-02-06")).toBe("lunar");
    expect(on("2027-02-20")).toBe("ramadan");
    expect(on("2027-03-11")).toBe("eid");
    expect(on("2027-08-17")).toBe("independence");
    expect(on("2027-10-01")).toBeUndefined();
  });
  it("finds the whole current or next run of every look", () => {
    expect(nextRun("newyear", "2027-01-02")).toEqual({ from: "2026-12-28", to: "2027-01-05" });
    for (const look of looks) {
      const run = nextRun(look, "2026-12-27")!;
      expect(inSeason(look, run.from) && inSeason(look, run.to), look).toBe(true);
      expect(run.to >= "2026-12-27", look).toBe(true);
    }
  });
  it("lets the owner decide", () => {
    expect(festiveOn({ ...auto, mode: "off" }, "2026-12-25")).toBeNull();
    expect(festiveOn({ ...auto, mode: "pick", pick: "spring" }, "2026-12-25")?.look).toBe("spring");
    expect(festiveOn({ ...auto, skip: ["christmas"] }, "2026-12-25")).toBeNull();
    const moments = [{ look: "holiday" as const, title: { id: "Ulang tahun", en: "Birthday" }, from: "2026-12-24", to: "2026-12-25" }];
    expect(festiveOn({ ...auto, moments }, "2026-12-25")).toEqual({ look: "holiday", title: moments[0].title });
    expect(festiveOn({ ...auto, moments }, "2026-12-26")?.look).toBe("christmas");
    expect(festiveOn({ ...auto, moments: [{ ...moments[0], title: { id: "", en: "" } }] }, "2026-12-25")?.title).toEqual(seasons.holiday.greeting);
  });
  it.each(looks)("%s keeps every menu text readable", (look) => {
    const block = new RegExp(`\\[data-season="${look}"\\] \\{([^}]+)\\}`).exec(css)![1];
    const token = Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
    for (const back of [token.navbar, token["navbar-hover"]]) {
      expect(contrast("#ffffff", back)).toBeGreaterThan(4.5);
      expect(contrast(token["navbar-muted"], back)).toBeGreaterThan(4.5);
      expect(contrast("#ffc65c", back)).toBeGreaterThan(4.5);
      expect(contrast(token.accent, back)).toBeGreaterThan(3);
    }
    expect(contrast(token["accent-foreground"], token.accent)).toBeGreaterThan(4.5);
    expect(contrast(token["accent-foreground"], token["accent-hover"])).toBeGreaterThan(4.5);
  });
});
