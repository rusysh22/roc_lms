import { describe, expect, it } from "vitest";
import { aboutOf, aboutShape, askKeys, asks, cleanPhone, joinAbout } from "@/content/about";
import { deviceOf } from "@/lib/device";

describe("answers about the learner", () => {
  it("reads Indonesian numbers however they are typed", () => {
    expect(["0812 3456 7890", "+62 812-3456-7890", "6281234567890"].map(cleanPhone)).toEqual(Array(3).fill("6281234567890"));
    expect(cleanPhone("12")).toBeNull();
  });
  it("keeps a number only with consent and drops empty answers", () => {
    const all = joinAbout({ job: "staff", city: "Kudus" }, { phone: "081234567890", contact: true, city: "" });
    expect(all).toEqual({ job: "staff", phone: "6281234567890", contact: true });
    expect(joinAbout(all, { contact: false })).toEqual({ job: "staff" });
  });
  it("refuses unknown answers and survives odd stored values", () => {
    expect(aboutShape.safeParse({ job: "wizard" }).success).toBe(false);
    expect(aboutOf({ job: "wizard", city: "Kudus", extra: 1 })).toEqual({ city: "Kudus" });
    expect(aboutOf(null)).toEqual({});
  });
  it("asks every question in both languages", () => {
    for (const k of askKeys) for (const l of [asks[k].title, asks[k].short, ...Object.values(asks[k].options)]) expect(l.id && l.en).toBeTruthy();
  });
  it("names a browser without its long description", () => {
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0")).toBe("Edge, Windows");
    expect(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe("Safari, iPhone");
    expect(deviceOf(null)).toBeNull();
  });
});
