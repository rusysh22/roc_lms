/** The practice boards: Pivot Table, charts, conditional formatting, and filters. Pure logic, shared by the board, the editor, and the tests. */
export const labKinds = ["pivot", "chart", "format", "filter"] as const;
export type LabKind = (typeof labKinds)[number];
/** What was set on the board. Flat text, so a goal fits in one spreadsheet cell. */
export type LabState = Record<string, string>;
export type LabValue = string | number;
export type LabData = { fields: string[]; rows: LabValue[][] };

export const calcs = ["sum", "count", "average", "max", "min"] as const;
export type Calc = (typeof calcs)[number];
export const plots = ["column", "bar", "line", "pie"] as const;
export type PlotType = (typeof plots)[number];
export const rules = ["gt", "lt", "between", "contains", "dup", "top", "above", "bars", "scale"] as const;
export type Rule = (typeof rules)[number];
export const paints = ["green", "amber", "red"] as const;
export type Paint = (typeof paints)[number];
export const filterOps = ["is", "contains", "gt", "lt"] as const;
export type FilterOp = (typeof filterOps)[number];

/** Which settings each board knows. Anything else is dropped on save. */
export const labKeys: Record<LabKind, string[]> = {
  pivot: ["rows", "cols", "vals", "calc", "show", "slicer", "pick", "chart"],
  chart: ["type", "label", "value"],
  format: ["field", "rule", "a", "b", "color", "whole"],
  filter: ["field", "op", "value", "sort", "dir", "unique"],
};
export const cleanState = (lab: LabKind, s: LabState): LabState => Object.fromEntries(labKeys[lab].filter((k) => s[k]?.trim()).map((k) => [k, s[k].trim()]));

export function readData(text: string): LabData {
  const [head = [], ...rest] = text.trim().split("\n").map((line) => line.split("|").map((v) => v.trim()));
  return { fields: head, rows: rest.map((row) => head.map((_, i) => { const v = row[i] ?? ""; return v !== "" && !Number.isNaN(Number(v)) ? Number(v) : v; })) };
}
export const isNumeric = (d: LabData, field: string) => { const i = d.fields.indexOf(field); return i >= 0 && d.rows.length > 0 && d.rows.every((r) => typeof r[i] === "number"); };

const months = ["jan", "feb", "mar", "apr", "mei", "may", "jun", "jul", "agu", "aug", "sep", "okt", "oct", "nov", "des", "dec"];
const monthAt = (v: LabValue) => (/^[a-z]{3,9}$/i.test(String(v)) ? months.indexOf(String(v).slice(0, 3).toLowerCase()) : -1);
/** Months keep their calendar order, like the built-in lists in Excel. */
export function order(a: LabValue, b: LabValue) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const [x, y] = [monthAt(a), monthAt(b)];
  if (x >= 0 && y >= 0) return x - y;
  return String(a).localeCompare(String(b), "id", { numeric: true, sensitivity: "base" });
}
export const valuesOf = (d: LabData, field: string) => { const i = d.fields.indexOf(field); return i < 0 ? [] : [...new Set(d.rows.map((r) => r[i]))].sort(order); };

function calculate(list: LabValue[], how: Calc): number | null {
  if (!list.length) return null;
  if (how === "count") return list.filter((v) => v !== "").length;
  const n = list.filter((v): v is number => typeof v === "number");
  if (!n.length) return how === "sum" ? 0 : null;
  const sum = n.reduce((a, b) => a + b, 0);
  return how === "sum" ? sum : how === "average" ? sum / n.length : how === "max" ? Math.max(...n) : Math.min(...n);
}
export type Pivot = { rowKeys: LabValue[]; colKeys: LabValue[]; body: (number | null)[][]; rowTotals: (number | null)[]; colTotals: (number | null)[]; grand: number | null; share: boolean };
/** A Pivot Table. Null until a value and at least one direction are chosen. */
export function pivot(d: LabData, s: LabState): Pivot | null {
  const at = (f?: string) => (f ? d.fields.indexOf(f) : -1);
  const [r, c, v, f] = [at(s.rows), at(s.cols), at(s.vals), at(s.slicer)];
  if (v < 0 || (r < 0 && c < 0)) return null;
  const how = (calcs as readonly string[]).includes(s.calc) ? (s.calc as Calc) : isNumeric(d, s.vals) ? "sum" : "count";
  const rows = f >= 0 && s.pick ? d.rows.filter((x) => String(x[f]) === s.pick) : d.rows;
  const keys = (i: number) => (i < 0 ? [] : [...new Set(rows.map((x) => x[i]))].sort(order));
  const [rowKeys, colKeys] = [keys(r), keys(c)];
  const share = s.show === "pct" && (how === "sum" || how === "count");
  const grand = calculate(rows.map((x) => x[v]), how);
  const get = (a?: LabValue, b?: LabValue) => {
    const n = calculate(rows.filter((x) => (a === undefined || x[r] === a) && (b === undefined || x[c] === b)).map((x) => x[v]), how);
    return share && n !== null && grand ? n / grand : n;
  };
  return {
    rowKeys, colKeys, share, grand: share && grand ? 1 : grand,
    body: (r < 0 ? [undefined] : rowKeys).map((a) => (c < 0 ? [undefined] : colKeys).map((b) => get(a, b))),
    rowTotals: rowKeys.map((a) => get(a)), colTotals: colKeys.map((b) => get(undefined, b)),
  };
}
export type Series = { labels: string[]; series: { name: string; values: (number | null)[] }[] };
/** What a PivotChart draws: rows along the axis, columns as series. */
export function pivotSeries(p: Pivot, name: string): Series {
  if (!p.rowKeys.length) return { labels: p.colKeys.map(String), series: [{ name, values: p.body[0] }] };
  return { labels: p.rowKeys.map(String), series: p.colKeys.length ? p.colKeys.map((k, c) => ({ name: String(k), values: p.body.map((row) => row[c]) })) : [{ name, values: p.body.map((row) => row[0]) }] };
}
export function chartSeries(d: LabData, s: LabState): Series | null {
  const [l, v] = [d.fields.indexOf(s.label ?? ""), d.fields.indexOf(s.value ?? "")];
  if (l < 0 || v < 0 || !isNumeric(d, s.value) || !(plots as readonly string[]).includes(s.type)) return null;
  return { labels: d.rows.map((r) => String(r[l])), series: [{ name: s.value, values: d.rows.map((r) => r[v] as number) }] };
}

export type Painted = { cells: Map<string, Paint>; bars: Map<string, number>; scale: Map<string, number> };
/** Conditional formatting: which cells get a colour, a data bar, or a shade. Keys are "row,column". */
export function painted(d: LabData, s: LabState): Painted {
  const out: Painted = { cells: new Map(), bars: new Map(), scale: new Map() };
  const f = d.fields.indexOf(s.field ?? "");
  if (f < 0) return out;
  const list = d.rows.map((r) => r[f]);
  const n = list.filter((v): v is number => typeof v === "number");
  const [a, b] = [Number(s.a), Number(s.b)];
  const has = (v?: string) => Boolean(v?.trim());
  const ranked = [...n].sort((x, y) => y - x);
  const mean = n.reduce((x, y) => x + y, 0) / (n.length || 1);
  const test = (v: LabValue): boolean => {
    if (s.rule === "contains") return has(s.a) && String(v).toLowerCase().includes(s.a.trim().toLowerCase());
    if (s.rule === "dup") return v !== "" && list.filter((x) => String(x).toLowerCase() === String(v).toLowerCase()).length > 1;
    if (typeof v !== "number") return false;
    if (s.rule === "gt") return has(s.a) && v > a;
    if (s.rule === "lt") return has(s.a) && v < a;
    if (s.rule === "between") return has(s.a) && has(s.b) && v >= Math.min(a, b) && v <= Math.max(a, b);
    if (s.rule === "top") return a >= 1 && v >= (ranked[Math.min(ranked.length, Math.floor(a)) - 1] ?? Infinity);
    return s.rule === "above" && v > mean;
  };
  const color = (paints as readonly string[]).includes(s.color) ? (s.color as Paint) : "green";
  const [low, high] = [Math.min(...n), Math.max(...n)];
  list.forEach((v, r) => {
    if (s.rule === "bars" && typeof v === "number" && high > 0) out.bars.set(`${r},${f}`, Math.max(0, v / high));
    else if (s.rule === "scale" && typeof v === "number") out.scale.set(`${r},${f}`, high === low ? 1 : (v - low) / (high - low));
    else if (test(v)) for (let c = 0; c < d.fields.length; c++) if (c === f || s.whole) out.cells.set(`${r},${c}`, color);
  });
  return out;
}
/** Row numbers that stay after removing duplicates and filtering, in sorted order. */
export function filtered(d: LabData, s: LabState): number[] {
  const at = (f?: string) => d.fields.indexOf(f ?? "");
  const [f, by, u] = [at(s.field), at(s.sort), at(s.unique)];
  const seen = new Set<string>();
  let list = d.rows.map((_, i) => i);
  if (u >= 0) list = list.filter((i) => { const k = String(d.rows[i][u]).toLowerCase(); return !seen.has(k) && Boolean(seen.add(k)); });
  if (f >= 0 && s.value?.trim()) list = list.filter((i) => {
    const v = d.rows[i][f];
    if (s.op === "gt" || s.op === "lt") return typeof v === "number" && (s.op === "gt" ? v > Number(s.value) : v < Number(s.value));
    const [x, y] = [String(v).toLowerCase(), s.value.trim().toLowerCase()];
    return s.op === "contains" ? x.includes(y) : x === y;
  });
  if (by >= 0) list.sort((a, b) => order(d.rows[a][by], d.rows[b][by]) * (s.dir === "desc" ? -1 : 1) || a - b);
  return list;
}

/** What someone sees on the board. Two different routes to the same result both count. */
export function outcome(lab: LabKind, d: LabData, s: LabState, goal: LabState): string | null {
  if (lab === "chart") return chartSeries(d, s) && JSON.stringify([s.type, s.label, s.value]);
  if (lab === "pivot") {
    const p = pivot(d, s);
    return p && JSON.stringify([p, goal.chart ? s.chart : 0, goal.slicer ? [s.slicer, s.pick] : 0]);
  }
  if (lab === "format") {
    const p = painted(d, s);
    return p.cells.size + p.bars.size + p.scale.size ? JSON.stringify([[...p.cells], [...p.bars], [...p.scale]]) : null;
  }
  const list = filtered(d, s);
  return list.length && list.join() !== d.rows.map((_, i) => i).join() ? list.join() : null;
}
export function met(lab: LabKind, d: LabData, s: LabState, goal: LabState) {
  const want = outcome(lab, d, goal, goal);
  return want !== null && outcome(lab, d, s, goal) === want;
}
/** A board can be published once its goal shows something. */
export const labReady = (b: { lab: LabKind; data: string; goal: LabState }) => { const d = readData(b.data); return d.fields.length > 1 && d.rows.length > 0 && outcome(b.lab, d, b.goal, b.goal) !== null; };
