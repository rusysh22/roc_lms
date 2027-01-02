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
  | { k: "text"; s: string; x: number; y: number; size: number; font: Font; fill: string; at: "start" | "middle" | "end"; opacity?: number }
  | { k: "path"; d: string; fill?: string; stroke?: string; width?: number; opacity?: number; x?: number; y?: number; scale?: number };
export type Measure = (s: string, font: Font, size: number) => number;
export type Sheet = {
  tier: CertTier; heading: string; no: string; given: string; name: string; reason: string; title: string; facts: string; about: string; date: string;
  signer: { name: string; role: string; sign: string }; code: string; site: string; qr: boolean[][];
};

type Look = {
  paper: string; ink: string; soft: string; title: string; pen: string;
  /** Frame and seal: the dark ground, the metal, and the two ends of its shine. */
  band: string; metal: string; pale: string; deep: string;
  /** Width of the woven frame. The black one has lines and steps instead. */
  thick: number; level: 0 | 1 | 2 | 3;
};
/** Every level adds something to the one before: laurel, then rays and a ribbon, then black paper with gold ink. */
export const looks: Record<CertTier, Look> = {
  emerald: { paper: "#fdfbf5", ink: "#14211a", soft: "#55615a", title: "#0b5c30", pen: "#16294f", band: "#0b3d24", metal: "#c39a3b", pale: "#f0dea8", deep: "#8d6a1c", thick: 18, level: 0 },
  silver: { paper: "#f7f9fb", ink: "#131b23", soft: "#505d69", title: "#2b3f55", pen: "#16294f", band: "#22303e", metal: "#8c9dac", pale: "#f2f6f9", deep: "#5d6d7b", thick: 20, level: 1 },
  gold: { paper: "#fffaee", ink: "#231a08", soft: "#6b5a35", title: "#7a5206", pen: "#1b2a4d", band: "#5b3d06", metal: "#cf9a26", pale: "#ffeeb5", deep: "#8f6410", thick: 23, level: 2 },
  black: { paper: "#101114", ink: "#fbf3dc", soft: "#c9bb94", title: "#eac56a", pen: "#f3dfa4", band: "#08090a", metal: "#d6a63c", pale: "#fff0bf", deep: "#85601a", thick: 20, level: 3 },
};
/** The colour between two others. */
export function mix(from: string, to: string, t: number) {
  const part = (i: number) => { const [a, b] = [from, to].map((c) => parseInt(c.slice(i, i + 2), 16)); return Math.round(a + (b - a) * t).toString(16).padStart(2, "0"); };
  return `#${part(1)}${part(3)}${part(5)}`;
}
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
/** The same text always gives the same numbers from 0 to 1, another text gives others. */
function dice(seed: string) {
  let a = 2166136261;
  for (const ch of seed) a = Math.imul(a ^ ch.codePointAt(0)!, 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A ribbon of fine lines whose course belongs to one certificate. Printed over the name, so a changed name leaves a hole. */
export function lace(seed: string, from: number, width: number, y: number, tall: number, lines = 9) {
  const roll = dice(seed);
  const [turns, drift, lean] = [1.5 + roll() * 2, 0.8 + roll() * 1.8, roll() * Math.PI * 2];
  const [step, parts] = [width / 64, 64];
  let d = "";
  for (let i = 0; i < lines; i++) {
    const at = (k: number) => { const u = k / parts; return y + Math.sin(Math.PI * u) ** 0.6 * tall * Math.sin(u * turns * 2 * Math.PI + lean + (i / lines) * Math.PI * (1.15 + 0.55 * Math.cos(u * drift * Math.PI * 2 + lean))); };
    d += `M${n(from)} ${n(at(0))}`;
    for (let k = 1; k <= parts; k++) d += `L${n(from + k * step)} ${n(at(k))}`;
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

/** One side of a laurel wreath: leaves on both sides of a bent twig. */
function laurel(cx: number, cy: number, r: number, side: 1 | -1, skip: number) {
  let d = "";
  const leaf = (x: number, y: number, a: number, long: number) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
    d += `M${p(0, 0)}Q${p(long * 0.45, long * 0.34)} ${p(long, 0)}Q${p(long * 0.45, -long * 0.34)} ${p(0, 0)}Z`;
  };
  for (let i = skip; i < 9; i++) {
    const t = Math.PI / 2 + side * (0.22 + i * 0.235);
    const [x, y] = [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
    const along = t + (side * Math.PI) / 2;
    const long = 15 - i * 0.55;
    leaf(x, y, along - side * 0.62, long);
    leaf(x, y, along + side * 0.5, long * 0.86);
  }
  return d;
}

export function drawCertificate(v: Sheet, measure: Measure): Shape[] {
  const c = looks[v.tier];
  const { w, h } = PAGE;
  const [mid, edge, { thick, ink, soft }] = [w / 2, 20, c];
  const dark = c.level === 3;
  const out: Shape[] = [];
  const path = (d: string, more: Omit<Extract<Shape, { k: "path" }>, "k" | "d">) => out.push({ k: "path", d, ...more });
  const text = (s: string, x: number, y: number, size: number, font: Font, fill = ink, at: "start" | "middle" | "end" = "middle", opacity?: number) => { if (s) out.push({ k: "text", s, x, y, size, font, fill, at, ...(opacity && { opacity }) }); };
  /** How bright the metal is at a place, from 0 to 1. */
  const shine = (t: number) => (t < 0.5 ? mix(c.deep, c.metal, t * 2) : mix(c.metal, c.pale, t * 2 - 1));
  /** A strip of foil. Short pieces that overlap a little, because the PDF has no gradients. */
  const foil = (x: number, y: number, bw: number, bh: number) => {
    const wide = bw > bh;
    const [long, parts] = [Math.max(bw, bh), 48];
    // On light paper the brightest metal would vanish.
    const [low, high] = dark ? [0.02, 0.98] : [0.08, 0.66];
    for (let i = 0; i < parts; i++) {
      const [at, len] = [(i / parts) * long, long / parts + (i < parts - 1 ? 0.5 : 0)];
      path(wide ? box(x + at, y, len, bh) : box(x, y + at, bw, len), { fill: shine(low + (high - low) * (0.5 + 0.5 * Math.sin((i / parts) * Math.PI * 5 + (wide ? 0.4 : 1.7)))) });
    }
  };
  const foilFrame = (at: number, size: number) => { foil(at, at, w - 2 * at, size); foil(at, h - at - size, w - 2 * at, size); foil(at, at, size, h - 2 * at); foil(w - at - size, at, size, h - 2 * at); };

  path(box(0, 0, w, h), { fill: c.paper });
  const inner = dark ? 46 : edge + thick + 5;
  // Rays from the middle, held back where the words are.
  if (c.level > 1) {
    const rays = Array.from({ length: 120 }, (_, i) => {
      const a = (i / 120) * Math.PI * 2;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const far = Math.min((mid - inner) / Math.abs(dx || 1e-9), (300 - inner) / Math.abs(dy || 1e-9), (h - inner - 300) / Math.abs(dy || 1e-9));
      const near = far * (i % 2 ? 0.62 : 0.74);
      return `M${n(mid + dx * near)} ${n(300 + dy * near)}L${n(mid + dx * far)} ${n(300 + dy * far)}`;
    }).join("");
    path(rays, { stroke: c.metal, width: 0.55, opacity: dark ? 0.3 : 0.34 });
  }
  // Security print: a rosette behind the words.
  path(rosette(mid, 300, 262, 118, 30), { stroke: c.metal, width: 0.5, opacity: dark ? 0.2 : 0.17 });
  // Microprint: holder, code, and number in letters so small that a copy or a redrawn picture smears them.
  const tiny = `${v.name} ${v.code} ${v.no} `.toUpperCase();
  const space = w - 2 * inner - 20;
  const often = space / measure(tiny, "sans", 3);
  const endless = tiny.repeat(Math.ceil(often) + 2);
  for (let i = 0; i < 62; i++) {
    const from = (i * 17) % tiny.length;
    text(endless.slice(from, from + Math.max(tiny.length, Math.floor(often * tiny.length * 0.985))).trim(), mid, inner + 12 + i * ((h - 2 * inner - 18) / 61), 3, "sans", dark ? c.metal : c.title, "middle", dark ? 0.2 : 0.16);
  }

  const corners = (at: number) => [[at, at, 1, 1], [w - at, at, -1, 1], [at, h - at, 1, -1], [w - at, h - at, -1, -1]];
  if (dark) {
    // Steps and fans, like the doors of an old cinema.
    foilFrame(14, 3.2);
    path(box(21, 21, w - 42, h - 42), { stroke: c.metal, width: 0.6 });
    const stepped = (at: number, step: number) => { const [l, t, r, b] = [at, at, w - at, h - at]; return `M${l + 2 * step} ${t}H${r - 2 * step}V${t + step}H${r - step}V${t + 2 * step}H${r}V${b - 2 * step}H${r - step}V${b - step}H${r - 2 * step}V${b}H${l + 2 * step}V${b - step}H${l + step}V${b - 2 * step}H${l}V${t + 2 * step}H${l + step}V${t + step}H${l + 2 * step}Z`; };
    path(stepped(29, 13), { stroke: c.pale, width: 1.5 });
    path(stepped(34, 13), { stroke: c.metal, width: 0.6 });
    for (const [x, y, sx, sy] of corners(23)) {
      path(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * (Math.PI / 2); return `M${n(x + sx * Math.cos(a) * 7)} ${n(y + sy * Math.sin(a) * 7)}L${n(x + sx * Math.cos(a) * 25)} ${n(y + sy * Math.sin(a) * 25)}`; }).join(""), { stroke: c.metal, width: 0.9 });
      path(star(x + sx * 5, y + sy * 5, 4, 7, 2.2), { fill: c.pale });
    }
  } else {
    for (const [x, y, bw, bh] of [[edge, edge, w - 2 * edge, thick], [edge, h - edge - thick, w - 2 * edge, thick], [edge, edge, thick, h - 2 * edge], [w - edge - thick, edge, thick, h - 2 * edge]]) path(box(x, y, bw, bh), { fill: c.band });
    const [from, across, down] = [edge + thick, w - 2 * (edge + thick), h - 2 * (edge + thick)];
    const [far, low] = [w - edge - thick / 2, h - edge - thick / 2];
    const tallest = thick * 0.3;
    // More strands for every level.
    for (const [shift, tall] of [[0, tallest], [1, tallest], [0, tallest * 0.48], [1, tallest * 0.48], ...(c.level > 1 ? [[0, tallest * 0.76], [1, tallest * 0.76]] : [])]) {
      const more = { stroke: tall > 3 ? c.metal : c.pale, width: tall > 3 ? 0.8 : 0.5 };
      for (const y of [edge + thick / 2, low]) path(wave(across, tall, across / 46, shift, (a, b) => `${n(from + a)} ${n(y + b)}`), more);
      for (const x of [edge + thick / 2, far]) path(wave(down, tall, down / 31, shift, (a, b) => `${n(x + b)} ${n(from + a)}`), more);
    }
    foilFrame(edge - 5, 1.6 + c.level * 0.9);
    foilFrame(edge + thick + 3, 1 + c.level * 0.5);
    for (const x of [edge + thick / 2, far]) for (const y of [edge + thick / 2, low]) {
      if (c.level === 0) { path(box(x - 15, y - 15, 30, 30), { fill: c.band, stroke: c.metal, width: 1 }); path(star(x, y, 4, 11, 3.6), { fill: c.pale }); path(ring(x, y, 1.9), { fill: c.band }); continue; }
      const r = 17 + c.level * 2;
      if (c.level === 2) path(star(x, y, 24, r + 4, r + 0.5), { fill: c.metal });
      path(ring(x, y, r), { fill: c.band, stroke: c.pale, width: 1.3 });
      path(rosette(x, y, r - 2.5, (r - 2.5) * 0.55, 9), { stroke: c.metal, width: 0.5 });
      path(star(x, y, c.level === 2 ? 8 : 4, r * 0.56, r * 0.2), { fill: c.pale });
    }
    // Woven fans that grow out of the corners.
    if (c.level > 0) for (const [x, y, sx, sy] of corners(inner + 3)) path(Array.from({ length: 11 }, (_, i) => { const r = 26 + i * 4.6; return `M${n(x + sx * r)} ${n(y)}C${n(x + sx * r * 0.5)} ${n(y + sy * r * 0.16)} ${n(x + sx * r * 0.16)} ${n(y + sy * r * 0.5)} ${n(x)} ${n(y + sy * r)}`; }).join(""), { stroke: c.metal, width: 0.6, opacity: 0.6 });
  }

  const brand = "ExcelHack Academy";
  const wide = measure(brand, "sans", 14);
  for (const [i, d] of mark.entries()) path(d, { fill: c.title, opacity: i ? 0.78 : 1, x: mid - (wide + 30) / 2 - 2, y: 70, scale: 0.0235 });
  text(brand, mid - (wide + 30) / 2 + 30, 88, 14, "sans", c.title, "start");
  text(v.heading, mid, 142, 40, "display", c.title);
  text(v.no, mid, 162, 9.5, "sans", soft);
  // One star for every level, on both sides of the number.
  const gap = measure(v.no, "sans", 9.5) / 2 + 14;
  for (let i = 0; i < c.level; i++) for (const side of [-1, 1]) path(star(mid + side * (gap + i * 13), 158.7, 4, 5.2, 1.7), { fill: c.metal });
  text(v.given, mid, 197, 12, "text", soft);
  const name = fit(v.name, "display", 50, 20, 640, measure);
  text(name.s, mid, 247, name.size, "display", dark ? c.pale : ink);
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

  path(lace(`${v.code}${v.name}`, 74, w - 148, 236, 34), { stroke: c.metal, width: 0.45, opacity: 0.55 });
  path(lace(`${v.name}${v.code}`, 74, w - 148, 318, 26), { stroke: c.title, width: 0.4, opacity: 0.3 });

  // Seal in the middle, signature on the left, proof on the right.
  const [sx, sy] = [mid, c.level ? 474 : 478];
  if (c.level > 1) for (const side of [-1, 1]) {
    const at = (x: number, y: number) => `${n(sx + side * x)} ${n(sy + y)}`;
    path(`M${at(4, 30)}L${at(31, 27)}L${at(38, 70)}L${at(25, 62)}L${at(14, 73)}Z`, { fill: dark ? c.deep : c.band });
    path(`M${at(10, 32)}L${at(19, 68)}M${at(25, 30)}L${at(32.5, 66)}`, { stroke: c.metal, width: 1 });
  }
  if (c.level) for (const side of [1, -1] as const) path(laurel(sx, sy, 55, side, c.level > 1 ? 2 : 0), { fill: c.metal, opacity: 0.95 });
  // The rim is cut in facets, and every facet catches the light in its own way.
  const rim = 64;
  for (let i = 0; i < rim; i++) {
    const at = (k: number, r: number) => { const a = (k / rim) * Math.PI * 2 - Math.PI / 2; return `${n(sx + Math.cos(a) * r)} ${n(sy + Math.sin(a) * r)}`; };
    const [r1, r2] = i % 2 ? [42, 46] : [46, 42];
    path(`M${at(i, r1)}L${at(i + 1.15, r2)}L${at(i + 1.15, 30)}L${at(i, 30)}Z`, { fill: shine(Math.min(1, Math.max(0, 0.5 + 0.42 * Math.cos((i / rim) * Math.PI * 6 - 0.8) + (i % 2 ? 0.1 : -0.1)))) });
  }
  path(ring(sx, sy, 38.5), { fill: c.band, stroke: c.pale, width: 0.6 });
  path(rosette(sx, sy, 37, 24, 12 + c.level * 3), { stroke: c.metal, width: 0.5, opacity: 0.8 });
  path(ring(sx, sy, 25), { fill: c.band, stroke: c.pale, width: 1 + c.level * 0.25 });
  for (const [i, d] of mark.entries()) path(d, { fill: c.pale, opacity: i ? 0.78 : 1, x: sx - 587 * 0.031, y: sy - 566 * 0.031, scale: 0.031 });

  const left = 200;
  if (v.signer.sign) path(v.signer.sign, { stroke: c.pen, width: 2.6, x: left - 82, y: 440, scale: 0.55 });
  path(`M${left - 95} 500H${left + 95}`, { stroke: soft, width: 0.7 });
  const who = fit(v.signer.name, "sans", 11.5, 8, 210, measure);
  text(who.s, left, 516, who.size, "sans");
  const role = fit(v.signer.role, "text", 9.5, 7, 210, measure);
  text(role.s, left, 530, role.size, "text", soft);

  const [right, side] = [w - 200, 58];
  const unit = side / v.qr.length;
  // Scanners want an empty edge of four cells, most of all on black paper.
  const calm = Math.ceil(unit * 4);
  path(box(right - side / 2 - calm, 434 - calm, side + 2 * calm, side + 2 * calm), { fill: "#ffffff", stroke: c.metal, width: 0.7 });
  const exact = (x: number) => String(Math.round(x * 1000) / 1000);
  // Neighbouring cells become one bar, so no hairlines show between them.
  const bars = v.qr.map((row, r) => row.map((on, i) => {
    if (!on || row[i - 1]) return "";
    let run = 1;
    while (row[i + run]) run++;
    return `M${exact(right - side / 2 + i * unit)} ${exact(434 + r * unit)}h${exact(run * unit)}v${exact(unit)}h-${exact(run * unit)}Z`;
  }).join("")).join("");
  path(bars, { fill: "#0b0f0d" });
  text(v.code, right, 516, 11.5, "sans");
  const site = fit(v.site, "text", 9.5, 7, 210, measure);
  text(site.s, right, 530, site.size, "text", soft);
  return out;
}
