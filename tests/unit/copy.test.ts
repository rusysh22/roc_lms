import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { badges } from "@/content/badges";
import { basePrograms } from "@/content/certificates";
import { demos } from "@/content/demos";
import { seedCourses as courses, seedExercises as exercises, seedSite } from "@/content/seed";
import { shortcuts } from "@/content/shortcut-keys";
import { groupNames } from "@/content/shortcuts";
import { asks } from "@/content/about";
import { functionDocs } from "@/content/functions";
import { cms } from "@/i18n/cms";
import { messages } from "@/i18n/messages";
import { seasons } from "@/content/seasons";

/** Writing and icon rules from docs/03_DESIGN.md. */
const banned = /[\u2013\u2014\u00b7\u2022;\u26a1]|--/;
function* strings(value: unknown, at = ""): Generator<[string, string]> {
  if (typeof value === "string") yield [at, value];
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) yield* strings(v, `${at}.${k}`);
}
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.name === "generated" ? [] : f.isDirectory() ? files(path.join(dir, f.name)) : [path.join(dir, f.name)],
  );

describe("copy", () => {
  it.each([["messages", messages], ["cms", cms], ["courses", courses], ["exercises", exercises], ["functions", functionDocs], ["badges", badges], ["demos", demos.map((d) => [d.title, d.task])], ["site", seedSite], ["seasons", seasons], ["about", asks], ["certificates", basePrograms], ["shortcuts", [groupNames, ...Object.values(shortcuts).flat().map((s) => s.what)]]] as const)(
    "%s has no banned punctuation", (_, source) => {
      expect([...strings(source)].filter(([, s]) => banned.test(s))).toEqual([]);
    });
  it("has the same keys in both languages", () => {
    const keys = (v: unknown) => [...strings(v)].map(([k]) => k);
    expect(keys(messages.en)).toEqual(keys(messages.id));
    expect(keys(cms.en)).toEqual(keys(cms.id));
  });
  it("never falls back to the browser's own pop-ups or dropdowns", () => {
    for (const file of files("src").filter((f) => f.endsWith(".tsx"))) expect(/(?<![\w.])(?:window\.)?(?:confirm|alert|prompt)\((?!\))|<select\b/.exec(readFileSync(file, "utf8"))?.[0], file).toBeUndefined();
  });
  it("never uses a lightning icon, dashes, middle dots, or spaced capitals in components", () => {
    for (const file of files("src").filter((f) => f.endsWith(".tsx"))) {
      const source = readFileSync(file, "utf8");
      expect(/\bZap|\bBolt|[\u2013\u2014\u00b7\u2022]|&middot;|&mdash;|&ndash;|tracking-wide|"[^"]*(?<!:)\buppercase\b/.exec(source)?.[0], file).toBeUndefined();
    }
  });
});
