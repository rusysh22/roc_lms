import type { CertTier, Need, Program, Signer } from "@/content/certificates";
import type { L } from "@/content/types";
import { jakartaDay } from "./progress";

/** EHA/2026/12/00042. The month follows Jakarta, the last part never repeats. */
export const certNo = (c: { number: number; issuedAt: Date }) => `EHA/${jakartaDay(c.issuedAt).slice(0, 7).replace("-", "/")}/${String(c.number).padStart(5, "0")}`;
export const certFile = (c: { number: number; issuedAt: Date }) => `${certNo(c).replaceAll("/", "-")}.pdf`;
/** A complete number, as printed. */
export const isCertNo = (q: string) => /^eha[/-]\d{4}[/-]\d{2}[/-]\d{5,9}$/i.test(q.trim());
export function certNumberIn(q: string) {
  const m = /^(?:eha[/-]\d{4}[/-]\d{2}[/-])?0*(\d{1,9})$/i.exec(q.trim());
  return m ? Number(m[1]) : null;
}

/** What is kept with a certificate on the day it is issued. */
export type CertData = { kind: "course" | "program"; tier: CertTier; title: L; about: L | null; skills: L[]; lessons: number; practices: number; minutes: number; signer: Signer | null };

export type Step = { key: string; now: number; goal: number };
type Done = { metrics: Record<Need["metric"], number>; finished: string[] };
/** Every requirement with where the learner stands. Hidden courses are left out, because nobody can finish them. */
export function stepsOf(p: Program, s: Done, live: { slug: string }[]): Step[] {
  return [
    ...p.needs.map((n) => ({ key: n.metric, now: Math.min(n.goal, s.metrics[n.metric]), goal: n.goal })),
    ...p.courses.filter((slug) => live.some((c) => c.slug === slug)).map((slug) => ({ key: `course:${slug}`, now: s.finished.includes(slug) ? 1 : 0, goal: 1 })),
  ];
}
/** A program without a single requirement is never reached. */
export const reached = (steps: Step[]) => steps.length > 0 && steps.every((x) => x.now >= x.goal);
export const share = (steps: Step[]) => (steps.length ? steps.reduce((sum, x) => sum + x.now / x.goal, 0) / steps.length : 0);

/* The drawing. One list of shapes feeds the picture on the page and the PDF, so both always look the same. */
export const PAGE = { w: 842, h: 595 };
export type Font = "display" | "text" | "sans";
export type Shape =
  | { k: "text"; s: string; x: number; y: number; size: number; font: Font; fill: string; at: "start" | "middle" | "end" }
  | { k: "path"; d: string; fill?: string; stroke?: string; width?: number; opacity?: number; x?: number; y?: number; scale?: number };
export type Measure = (s: string, font: Font, size: number) => number;
export type Sheet = {
  tier: CertTier; heading: string; no: string; given: string; name: string; reason: string; title: string; facts: string; about: string; date: string;
  signer: { name: string; role: string; sign: string }; code: string; site: string; qr: boolean[][];
};

const looks: Record<CertTier, { band: string; metal: string; pale: string; title: string }> = {
  emerald: { band: "#0b3d24", metal: "#c39a3b", pale: "#e7d6a4", title: "#0b5c30" },
  silver: { band: "#2c3946", metal: "#8fa0ae", pale: "#dbe3ea", title: "#2c3946" },
  gold: { band: "#76530d", metal: "#d3a02c", pale: "#f3dc96", title: "#76530d" },
  black: { band: "#111214", metal: "#cfa03a", pale: "#f0d58c", title: "#111214" },
};
const [paper, ink, soft] = ["#fdfbf5", "#14211a", "#55615a"];
const n = (v: number) => String(Math.round(v * 10) / 10);
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
const ring = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x - r)} ${n(y)}Z`;
const star = (x: number, y: number, points: number, outer: number, inner: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => { const a = (i * Math.PI) / points - Math.PI / 2; const r = i % 2 ? inner : outer; return `${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`; }).join("L")}Z`;
/** A braid of waves, like the edge of a banknote. */
function wave(length: number, height: number, step: number, shift: number, place: (along: number, across: number) => string) {
  let d = "";
  for (let i = 0; i * step < length - 0.01; i++) {
    const [a, b] = [i * step, (i + 1) * step];
    const up = ((i + shift) % 2 ? 1 : -1) * height;
    d += `${i ? "" : `M${place(a, up)}`}C${place(a + step * 0.37, up)} ${place(b - step * 0.37, -up)} ${place(b, -up)}`;
  }
  return d;
}
/** Turned ellipses that weave a rosette. */
function rosette(cx: number, cy: number, a: number, b: number, count: number) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const t = (i * Math.PI) / count;
    const p = (x: number, y: number) => `${n(cx + x * Math.cos(t) - y * Math.sin(t))} ${n(cy + x * Math.sin(t) + y * Math.cos(t))}`;
    const [h, v] = [a * 0.5523, b * 0.5523];
    d += `M${p(a, 0)}C${p(a, v)} ${p(h, b)} ${p(0, b)}C${p(-h, b)} ${p(-a, v)} ${p(-a, 0)}C${p(-a, -v)} ${p(-h, -b)} ${p(0, -b)}C${p(h, -b)} ${p(a, -v)} ${p(a, 0)}Z`;
  }
  return d;
}
const mark = ["M380 102H790A283 283 0 0 1 790 668H158L100 573 150 485H765A95 95 0 0 0 765 295H270Z", "M388 668 270 850 380 1030H775C900 1030 1000 950 1073 825L938 742C895 805 840 850 745 850H503Z"];

/** The largest size that fits. Very long texts are cut with three dots. */
function fit(s: string, font: Font, size: number, least: number, width: number, measure: Measure): { s: string; size: number } {
  let now = size;
  while (now > least && measure(s, font, now) > width) now -= 0.5;
  let text = s;
  while (text.length > 4 && measure(text, font, now) > width) text = `${text.replace(/\.{3}$/, "").slice(0, -1).trimEnd()}...`;
  return { s: text, size: now };
}
export function wrapText(s: string, font: Font, size: number, width: number, lines: number, measure: Measure) {
  const out: string[] = [];
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const last = out.at(-1);
    if (last !== undefined && measure(`${last} ${word}`, font, size) <= width) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  if (out.length > lines) out.splice(lines - 1, Infinity, out.slice(lines - 1).join(" "));
  return out.map((row) => fit(row, font, size, size, width, measure).s);
}

export function drawCertificate(v: Sheet, measure: Measure): Shape[] {
  const c = looks[v.tier];
  const { w, h } = PAGE;
  const [mid, edge, thick] = [w / 2, 20, 18];
  const out: Shape[] = [];
  const path = (d: string, more: Omit<Extract<Shape, { k: "path" }>, "k" | "d">) => out.push({ k: "path", d, ...more });
  const text = (s: string, x: number, y: number, size: number, font: Font, fill = ink, at: "start" | "middle" | "end" = "middle") => { if (s) out.push({ k: "text", s, x, y, size, font, fill, at }); };

  path(box(0, 0, w, h), { fill: paper });
  // Security print: a rosette behind the words and a woven frame around them.
  path(rosette(mid, 300, 262, 118, 30), { stroke: c.metal, width: 0.5, opacity: 0.17 });
  for (const [x, y, bw, bh] of [[edge, edge, w - 2 * edge, thick], [edge, h - edge - thick, w - 2 * edge, thick], [edge, edge, thick, h - 2 * edge], [w - edge - thick, edge, thick, h - 2 * edge]]) path(box(x, y, bw, bh), { fill: c.band });
  const [from, across, down] = [edge + thick, w - 2 * (edge + thick), h - 2 * (edge + thick)];
  const [far, low] = [w - edge - thick / 2, h - edge - thick / 2];
  for (const [shift, tall] of [[0, 5.4], [1, 5.4], [0, 2.6], [1, 2.6]]) {
    const more = { stroke: tall > 3 ? c.metal : c.pale, width: tall > 3 ? 0.8 : 0.5 };
    for (const y of [edge + thick / 2, low]) path(wave(across, tall, across / 46, shift, (a, b) => `${n(from + a)} ${n(y + b)}`), more);
    for (const x of [edge + thick / 2, far]) path(wave(down, tall, down / 31, shift, (a, b) => `${n(x + b)} ${n(from + a)}`), more);
  }
  path(box(edge - 4, edge - 4, w - 2 * edge + 8, h - 2 * edge + 8), { stroke: c.metal, width: 1 });
  path(box(edge + thick + 5, edge + thick + 5, w - 2 * (edge + thick + 5), h - 2 * (edge + thick + 5)), { stroke: c.metal, width: 1 });
  for (const x of [edge + thick / 2, far]) for (const y of [edge + thick / 2, low]) {
    path(box(x - 15, y - 15, 30, 30), { fill: c.band, stroke: c.metal, width: 1 });
    path(star(x, y, 4, 11, 3.6), { fill: c.pale });
    path(ring(x, y, 1.9), { fill: c.band });
  }

  const brand = "ExcelHack Academy";
  const wide = measure(brand, "sans", 14);
  for (const [i, d] of mark.entries()) path(d, { fill: c.title, opacity: i ? 0.78 : 1, x: mid - (wide + 30) / 2 - 2, y: 70, scale: 0.0235 });
  text(brand, mid - (wide + 30) / 2 + 30, 88, 14, "sans", c.title, "start");
  text(v.heading, mid, 142, 40, "display", c.title);
  text(v.no, mid, 162, 9.5, "sans", soft);
  text(v.given, mid, 197, 12, "text", soft);
  const name = fit(v.name, "display", 50, 20, 640, measure);
  text(name.s, mid, 247, name.size, "display");
  const line = Math.max(300, Math.min(660, measure(name.s, "display", name.size) + 60));
  path(`M${n(mid - line / 2)} 262H${n(mid + line / 2)}`, { stroke: c.metal, width: 1 });
  path(star(mid, 262, 4, 6, 2), { fill: c.metal });
  text(v.reason, mid, 289, 12, "text", soft);
  const title = fit(v.title, "display", 30, 17, 640, measure);
  text(title.s, mid, 324, title.size, "display", c.title);
  let y = 347;
  for (const row of wrapText(v.about, "text", 10.5, 560, 2, measure)) { text(row, mid, y, 10.5, "text"); y += 15; }
  text(v.facts, mid, y + 3, 9.5, "sans", soft);
  text(v.date, mid, y + 21, 9.5, "sans", soft);

  // Seal in the middle, signature on the left, proof on the right.
  const [sx, sy] = [mid, 478];
  path(star(sx, sy, 32, 46, 42), { fill: c.metal });
  path(ring(sx, sy, 38.5), { fill: c.band });
  path(rosette(sx, sy, 37, 24, 12), { stroke: c.metal, width: 0.5, opacity: 0.8 });
  path(ring(sx, sy, 25), { fill: c.band, stroke: c.pale, width: 1 });
  for (const [i, d] of mark.entries()) path(d, { fill: c.pale, opacity: i ? 0.78 : 1, x: sx - 587 * 0.031, y: sy - 566 * 0.031, scale: 0.031 });

  const left = 200;
  if (v.signer.sign) path(v.signer.sign, { stroke: "#16294f", width: 2.6, x: left - 82, y: 440, scale: 0.55 });
  path(`M${left - 95} 500H${left + 95}`, { stroke: soft, width: 0.7 });
  const who = fit(v.signer.name, "sans", 11.5, 8, 210, measure);
  text(who.s, left, 516, who.size, "sans");
  const role = fit(v.signer.role, "text", 9.5, 7, 210, measure);
  text(role.s, left, 530, role.size, "text", soft);

  const [right, side] = [w - 200, 58];
  const unit = side / v.qr.length;
  path(box(right - side / 2 - 4, 434, side + 8, side + 8), { fill: "#ffffff", stroke: c.metal, width: 0.7 });
  const exact = (x: number) => String(Math.round(x * 1000) / 1000);
  // Neighbouring cells become one bar, so no hairlines show between them.
  const bars = v.qr.map((row, r) => row.map((on, i) => {
    if (!on || row[i - 1]) return "";
    let run = 1;
    while (row[i + run]) run++;
    return `M${exact(right - side / 2 + i * unit)} ${exact(438 + r * unit)}h${exact(run * unit)}v${exact(unit)}h-${exact(run * unit)}Z`;
  }).join("")).join("");
  path(bars, { fill: "#0b0f0d" });
  text(v.code, right, 516, 11.5, "sans");
  const site = fit(v.site, "text", 9.5, 7, 210, measure);
  text(site.s, right, 530, site.size, "text", soft);
  return out;
}
