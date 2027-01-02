import { describe, expect, it } from "vitest";
import { basePrograms, certTiers, type Program } from "@/content/certificates";
import { seedCourses, seedExercises } from "@/content/seed";
import { certFile, certNo, certNumberIn, isCertNo, drawCertificate, lace, reached, share, stepsOf, wrapText, type Measure, type Sheet } from "@/lib/certificate";

const measure: Measure = (s, _f, size) => s.length * size * 0.5;
const done = { metrics: { courses: 3, studies: 0, solved: 20, lessons: 30 }, finished: ["a"] };
const program = (v: Partial<Program>): Program => ({ ...basePrograms[0], needs: [], courses: [], ...v });
const sheet: Sheet = { tier: "gold", heading: "Sertifikat", no: "Nomor 1", given: "Diberikan kepada", name: "Rina", reason: "atas", title: "Praktisi", facts: "8 pelajaran", about: "Mampu", date: "Hari ini", signer: { name: "Dewi", role: "Direktur", sign: "M1 1L2 2" }, code: "ABC", site: "excelhack.id", qr: [[true, true, false], [false, true, false], [true, false, true]] };

describe("certificate numbers", () => {
  const c = { number: 42, issuedAt: new Date("2026-12-31T18:00:00Z") };
  it("follow the month in Jakarta", () => {
    expect(certNo(c)).toBe("EHA/2027/01/00042");
    expect(certFile(c)).toBe("EHA-2027-01-00042.pdf");
  });
  it("are found again in any spelling", () => {
    for (const q of ["EHA/2027/01/00042", "eha-2027-01-00042", "00042", " 42 "]) expect(certNumberIn(q), q).toBe(42);
    for (const q of ["Rina", "EHA/2027", "42a"]) expect(certNumberIn(q), q).toBeNull();
    expect(["EHA/2027/01/00042", "eha-2027-01-00042", "42", "ABCDE23456"].map(isCertNo)).toEqual([true, true, false, false]);
  });
});

describe("milestones", () => {
  it("need every requirement", () => {
    const p = program({ needs: [{ metric: "courses", goal: 3 }, { metric: "solved", goal: 40 }] });
    expect(reached(stepsOf(p, done, []))).toBe(false);
    expect(share(stepsOf(p, done, []))).toBe(0.75);
    expect(reached(stepsOf(program({ needs: [{ metric: "courses", goal: 2 }] }), done, []))).toBe(true);
  });
  it("skip hidden courses, and never count an empty list as reached", () => {
    expect(reached(stepsOf(program({ courses: ["a", "gone"] }), done, [{ slug: "a" }]))).toBe(true);
    expect(reached(stepsOf(program({ courses: ["a", "b"] }), done, [{ slug: "a" }, { slug: "b" }]))).toBe(false);
    expect(reached(stepsOf(program({ courses: ["gone"] }), done, []))).toBe(false);
  });
  it("can be reached with the material we ship", () => {
    const most = { courses: seedCourses.filter((c) => c.kind !== "case").length, studies: seedCourses.filter((c) => c.kind === "case").length, solved: seedExercises.length, lessons: Infinity };
    for (const p of basePrograms) for (const n of p.needs) expect(n.goal, `${p.id} ${n.metric}`).toBeLessThanOrEqual(most[n.metric]);
  });
});

describe("the drawing", () => {
  const texts = (v: Partial<Sheet>) => drawCertificate({ ...sheet, ...v }, measure).filter((s) => s.k === "text");
  it("has no broken numbers in any look", () => {
    for (const tier of [...certTiers, "emerald"] as const) for (const s of drawCertificate({ ...sheet, tier }, measure)) expect(JSON.stringify(s)).not.toMatch(/NaN|undefined|null|Infinity/);
  });
  it("shrinks a long name instead of leaving the page", () => {
    const name = "Raden Mas Bambang Kusumawardhana Adiningrat Suryaningrat";
    const shown = texts({ name }).find((s) => s.k === "text" && s.s.startsWith("Raden"));
    expect(shown?.k === "text" && measure(shown.s, "display", shown.size)).toBeLessThanOrEqual(640);
  });
  it("repeats holder, code, and number in microprint, always behind the QR code", () => {
    const shapes = drawCertificate({ ...sheet, name: "Rina Putri", code: "KODE77" }, measure);
    const tiny = shapes.flatMap((s, i) => (s.k === "text" && s.size < 4 ? [{ s, i }] : []));
    expect(tiny.length).toBeGreaterThan(25);
    for (const { s } of tiny) expect(s.s).toContain("RINA PUTRI KODE77 NOMOR 1");
    expect(Math.max(...tiny.map((x) => x.i))).toBeLessThan(shapes.findIndex((s) => s.k === "path" && s.fill === "#ffffff"));
    for (const { s } of tiny) expect(measure(s.s, "sans", s.size)).toBeLessThanOrEqual(842 - 2 * 48 - 20);
  });
  it("weaves another ribbon for every name and code, and the same one every time", () => {
    const drawn = (v: Partial<Sheet>) => JSON.stringify(drawCertificate({ ...sheet, ...v }, measure).filter((s) => s.k === "path" && (s.width ?? 1) < 0.5));
    expect(drawn({})).toBe(drawn({}));
    expect(drawn({ name: "Rini" })).not.toBe(drawn({}));
    expect(drawn({ code: "ABD" })).not.toBe(drawn({}));
    expect(lace("a", 0, 100, 0, 10)).not.toMatch(/NaN/);
  });
  it("wraps and cuts", () => {
    expect(wrapText("satu dua tiga", "text", 10, 45, 2, measure)).toEqual(["satu dua", "tiga"]);
    expect(wrapText("satu dua tiga empat lima", "text", 10, 45, 2, measure).at(-1)).toMatch(/\.\.\.$/);
  });
});
