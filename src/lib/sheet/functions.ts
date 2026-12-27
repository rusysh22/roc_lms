export type Err = { err: string };
export type Val = number | string | boolean | null | Err;
export type Grid = { grid: Val[][] };
export type Arg = Val | Grid;

export const err = (code: string): Err => ({ err: code });
export const isErr = (v: unknown): v is Err =>
  typeof v === "object" && v !== null && "err" in v;
export const isGrid = (v: unknown): v is Grid =>
  typeof v === "object" && v !== null && "grid" in v;

const NA = err("#N/A");
const VALUE = err("#VALUE!");
const NUM = err("#NUM!");
const DIV = err("#DIV/0!");
const REF = err("#REF!");

/** Thrown inside functions, caught by the evaluator. */
export class Raise extends Error {
  constructor(public value: Err) {
    super(value.err);
  }
}
const raise = (e: Err): never => {
  throw new Raise(e);
};

export function scalar(a: Arg | undefined): Val {
  if (a === undefined) return null;
  if (!isGrid(a)) return a;
  return a.grid.length === 1 && a.grid[0].length === 1 ? a.grid[0][0] : VALUE;
}
export function num(a: Arg | undefined): number {
  const v = scalar(a);
  if (isErr(v)) return raise(v);
  if (v === null) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = Number(v.trim());
  return v.trim() === "" || Number.isNaN(n) ? raise(VALUE) : n;
}
export function text(a: Arg | undefined): string {
  const v = scalar(a);
  if (isErr(v)) return raise(v);
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return typeof v === "number" ? String(Number(v.toPrecision(15))) : v;
}
export function bool(a: Arg | undefined): boolean {
  const v = scalar(a);
  if (isErr(v)) return raise(v);
  if (typeof v === "string") {
    if (/^true$/i.test(v)) return true;
    if (/^false$/i.test(v)) return false;
    return raise(VALUE);
  }
  return Boolean(v);
}
const rank = (v: Val) =>
  typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
export function compare(a: Val, b: Val): number {
  if (isErr(a)) return raise(a);
  if (isErr(b)) return raise(b);
  const blank = (other: Val): Val =>
    typeof other === "string" ? "" : typeof other === "boolean" ? false : 0;
  const x = a ?? blank(b);
  const y = b ?? blank(a);
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  if (typeof x === "string" && typeof y === "string") {
    const [l, r] = [x.toLowerCase(), y.toLowerCase()];
    return l < r ? -1 : l > r ? 1 : 0;
  }
  return Number(x) - Number(y);
}

const flat = (a: Arg): Val[] => (isGrid(a) ? a.grid.flat() : [a]);
function numbers(args: Arg[]): number[] {
  const out: number[] = [];
  for (const a of args) {
    if (isGrid(a)) {
      for (const v of a.grid.flat()) {
        if (isErr(v)) raise(v);
        if (typeof v === "number") out.push(v);
      }
    } else if (a !== null) out.push(num(a));
  }
  return out;
}
const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
const need = (args: Arg[], min: number, max = min) => {
  if (args.length < min || args.length > max) raise(err("#ARGS!"));
};

function wildcard(pattern: string) {
  const source = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/~([*?])|\*|\?/g, (m, esc) =>
      esc ? `\\${esc}` : m === "*" ? "[^]*" : "[^]",
    );
  return new RegExp(`^${source}$`, "i");
}
function criterion(c: Val): (v: Val) => boolean {
  if (isErr(c)) return raise(c);
  if (typeof c !== "string") return (v) => v !== null && !isErr(v) && v === (c ?? 0);
  const [, op = "", rest] = /^(<>|<=|>=|=|<|>)?([^]*)$/.exec(c)!;
  const n = rest.trim() === "" ? NaN : Number(rest);
  if (op === "" || op === "=" || op === "<>") {
    const re = Number.isNaN(n) ? wildcard(rest) : null;
    const hit = (v: Val) =>
      isErr(v)
        ? false
        : re
          ? rest === ""
            ? v === null || v === ""
            : typeof v === "string" && re.test(v)
          : v === n || (typeof v === "string" && v.trim() !== "" && Number(v) === n);
    return op === "<>" ? (v) => !hit(v) : hit;
  }
  return (v) => {
    if (v === null || isErr(v)) return false;
    const target = Number.isNaN(n) ? rest : n;
    if (typeof v !== typeof target) return false;
    const d = compare(v, target);
    return op === "<" ? d < 0 : op === ">" ? d > 0 : op === "<=" ? d <= 0 : d >= 0;
  };
}
const asGrid = (a: Arg): Val[][] => (isGrid(a) ? a.grid : [[a]]);
/** Cells of `target` whose paired criteria all match. */
function matching(target: Arg, pairs: Arg[]): Val[] {
  const base = asGrid(target);
  if (!pairs.length || pairs.length % 2) raise(err("#ARGS!"));
  const tests: { g: Val[][]; ok: (v: Val) => boolean }[] = [];
  for (let i = 0; i < pairs.length; i += 2)
    tests.push({ g: asGrid(pairs[i]), ok: criterion(scalar(pairs[i + 1])) });
  for (const { g } of tests)
    if (g.length !== base.length || g[0].length !== base[0].length) raise(VALUE);
  return base.flatMap((row, r) =>
    row.filter((_, c) => tests.every(({ g, ok }) => ok(g[r][c]))),
  );
}
const onlyNumbers = (list: Val[]) => {
  const bad = list.find(isErr);
  if (bad) raise(bad);
  return list.filter((v): v is number => typeof v === "number");
};
const mean = (list: number[]) =>
  list.length ? total(list) / list.length : raise(DIV);

function roundTo(x: number, digits: number, how: (n: number) => number) {
  const f = 10 ** Math.trunc(digits);
  const scaled = Number((Math.abs(x) * f).toPrecision(15));
  return (Math.sign(x) * how(scaled)) / f;
}
/** Position of `key`: exact when type is 0, last value <= key when 1. */
function position(key: Val, list: Val[], type: number): number {
  if (isErr(key)) return raise(key);
  if (type === 0) {
    const re =
      typeof key === "string" && /[*?]/.test(key) ? wildcard(key) : null;
    return list.findIndex(
      (v) =>
        v !== null &&
        !isErr(v) &&
        (re ? typeof v === "string" && re.test(v) : compare(v, key) === 0),
    );
  }
  let best = -1;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (v === null || isErr(v) || typeof v !== typeof key) continue;
    const d = compare(v, key);
    if (type > 0 ? d <= 0 : d >= 0) best = i;
    else break;
  }
  return best;
}
function lookup(args: Arg[], vertical: boolean): Val {
  need(args, 3, 4);
  const g = asGrid(args[1]);
  const table = vertical ? g : g[0].map((_, c) => g.map((row) => row[c]));
  const index = Math.trunc(num(args[2]));
  if (index < 1) return VALUE;
  if (index > table[0].length) return REF;
  const approx = args.length < 4 || bool(args[3]);
  const at = position(scalar(args[0]), table.map((row) => row[0]), approx ? 1 : 0);
  return at < 0 ? NA : table[at][index - 1];
}
const EPOCH = Date.UTC(1899, 11, 30);
export const toSerial = (y: number, m: number, d: number) =>
  Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
export const fromSerial = (n: number) => new Date(EPOCH + Math.floor(n) * 86400000);
const proper = (s: string) =>
  s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
const cap = (s: string) => (s.length > 4000 ? raise(VALUE) : s);
const count = (n: number) => (n < 0 ? raise(VALUE) : Math.trunc(n));
function find(args: Arg[], fold: boolean) {
  need(args, 2, 3);
  const [a, b] = [text(args[0]), text(args[1])].map((s) => (fold ? s.toLowerCase() : s));
  const at = b.indexOf(a, args[2] === undefined ? 0 : num(args[2]) - 1);
  return at < 0 ? raise(VALUE) : at + 1;
}

/** The same day some months later, or the last day when that month is shorter. */
function addMonths(serial: number, by: number) {
  const d = fromSerial(serial);
  const [y, m] = [d.getUTCFullYear(), d.getUTCMonth() + Math.trunc(by)];
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return { same: toSerial(y, m + 1, Math.min(d.getUTCDate(), last)), end: toSerial(y, m + 1, last) };
}
function dateDif(a: Arg[]): Val {
  need(a, 3);
  const [from, to] = [Math.floor(num(a[0])), Math.floor(num(a[1]))];
  if (from > to) return NUM;
  const [x, y] = [fromSerial(from), fromSerial(to)];
  const months = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth() - (y.getUTCDate() < x.getUTCDate() ? 1 : 0);
  const unit = text(a[2]).toUpperCase();
  return unit === "D" ? to - from : unit === "M" ? months : unit === "Y" ? Math.floor(months / 12) : unit === "YM" ? months % 12 : NUM;
}

export const FUNCTIONS: Record<string, (args: Arg[]) => Val> = {
  SUM: (a) => total(numbers(a)),
  PRODUCT: (a) => numbers(a).reduce((x, y) => x * y, 1),
  AVERAGE: (a) => mean(numbers(a)),
  MIN: (a) => Math.min(...(numbers(a).length ? numbers(a) : [0])),
  MAX: (a) => Math.max(...(numbers(a).length ? numbers(a) : [0])),
  COUNT: (a) => a.flatMap(flat).filter((v) => typeof v === "number").length,
  COUNTA: (a) => a.flatMap(flat).filter((v) => v !== null).length,
  COUNTBLANK: (a) => a.flatMap(flat).filter((v) => v === null || v === "").length,
  MEDIAN: (a) => {
    const l = numbers(a).sort((x, y) => x - y);
    if (!l.length) return NUM;
    const m = l.length >> 1;
    return l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2;
  },
  LARGE: (a) => {
    need(a, 2);
    return numbers([a[0]]).sort((x, y) => y - x)[num(a[1]) - 1] ?? NUM;
  },
  SMALL: (a) => {
    need(a, 2);
    return numbers([a[0]]).sort((x, y) => x - y)[num(a[1]) - 1] ?? NUM;
  },
  RANK: (a) => {
    need(a, 2, 3);
    const x = num(a[0]);
    const list = numbers([a[1]]);
    if (!list.includes(x)) return NA;
    const up = a.length > 2 && num(a[2]) !== 0;
    return 1 + list.filter((v) => (up ? v < x : v > x)).length;
  },
  SUMPRODUCT: (a) => {
    const grids = a.map(asGrid);
    if (grids.some((g) => g.length !== grids[0].length || g[0].length !== grids[0][0].length))
      return VALUE;
    return total(
      grids[0].flatMap((row, r) =>
        row.map((_, c) =>
          grids.reduce((acc, g) => {
            const v = g[r][c];
            if (isErr(v)) raise(v);
            return acc * (typeof v === "number" ? v : 0);
          }, 1),
        ),
      ),
    );
  },
  SUMIF: (a) => {
    need(a, 2, 3);
    return total(onlyNumbers(matching(a[2] ?? a[0], [a[0], a[1]])));
  },
  SUMIFS: (a) => total(onlyNumbers(matching(a[0], a.slice(1)))),
  COUNTIF: (a) => {
    need(a, 2);
    return matching(a[0], a).length;
  },
  COUNTIFS: (a) => {
    need(a, 2, 40);
    return matching(a[0], a).length;
  },
  AVERAGEIF: (a) => {
    need(a, 2, 3);
    return mean(onlyNumbers(matching(a[2] ?? a[0], [a[0], a[1]])));
  },
  AVERAGEIFS: (a) => mean(onlyNumbers(matching(a[0], a.slice(1)))),
  MAXIFS: (a) => Math.max(...[onlyNumbers(matching(a[0], a.slice(1)))].map((l) => (l.length ? Math.max(...l) : 0))),
  MINIFS: (a) => Math.min(...[onlyNumbers(matching(a[0], a.slice(1)))].map((l) => (l.length ? Math.min(...l) : 0))),
  /** Rows never hide in this sheet, so the 1 and 101 codes agree. */
  SUBTOTAL: (a) => {
    need(a, 2, 40);
    const name = ["AVERAGE", "COUNT", "COUNTA", "MAX", "MIN", "PRODUCT", "", "", "SUM"][(num(a[0]) % 100) - 1];
    return name ? FUNCTIONS[name](a.slice(1)) : VALUE;
  },
  CHOOSE: (a) => {
    need(a, 2, 40);
    const n = Math.trunc(num(a[0]));
    return n < 1 || n >= a.length ? VALUE : scalar(a[n]);
  },
  SWITCH: (a) => {
    need(a, 3, 60);
    const key = scalar(a[0]);
    let i = 1;
    for (; i + 1 < a.length; i += 2) if (compare(key, scalar(a[i])) === 0) return scalar(a[i + 1]);
    return i < a.length ? scalar(a[i]) : NA;
  },
  AND: (a) => a.flatMap(flat).filter((v) => v !== null).every((v) => bool(v)),
  OR: (a) => a.flatMap(flat).filter((v) => v !== null).some((v) => bool(v)),
  NOT: (a) => (need(a, 1), !bool(a[0])),
  VLOOKUP: (a) => lookup(a, true),
  HLOOKUP: (a) => lookup(a, false),
  XLOOKUP: (a) => {
    need(a, 3, 4);
    const at = position(scalar(a[0]), flat(a[1]), 0);
    return at < 0 ? (a.length > 3 ? scalar(a[3]) : NA) : (flat(a[2])[at] ?? null);
  },
  MATCH: (a) => {
    need(a, 2, 3);
    const at = position(scalar(a[0]), flat(a[1]), a.length < 3 ? 1 : num(a[2]));
    return at < 0 ? NA : at + 1;
  },
  INDEX: (a) => {
    need(a, 2, 3);
    const g = asGrid(a[0]);
    let r = num(a[1]);
    let c = a.length > 2 ? num(a[2]) : 1;
    if (a.length < 3 && g.length === 1) [r, c] = [1, r];
    const v = g[r - 1]?.[c - 1];
    return v === undefined ? REF : v;
  },
  LEFT: (a) => (need(a, 1, 2), text(a[0]).slice(0, a.length > 1 ? count(num(a[1])) : 1)),
  RIGHT: (a) => {
    need(a, 1, 2);
    const n = a.length > 1 ? count(num(a[1])) : 1;
    return n === 0 ? "" : text(a[0]).slice(-n);
  },
  MID: (a) => {
    need(a, 3);
    const start = num(a[1]);
    if (start < 1) return VALUE;
    return text(a[0]).slice(start - 1, start - 1 + count(num(a[2])));
  },
  LEN: (a) => (need(a, 1), text(a[0]).length),
  UPPER: (a) => (need(a, 1), text(a[0]).toUpperCase()),
  LOWER: (a) => (need(a, 1), text(a[0]).toLowerCase()),
  PROPER: (a) => (need(a, 1), proper(text(a[0]))),
  TRIM: (a) => (need(a, 1), text(a[0]).replace(/ +/g, " ").replace(/^ | $/g, "")),
  VALUE: (a) => (need(a, 1), num(a[0])),
  CONCAT: (a) => cap(a.flatMap(flat).map(text).join("")),
  CONCATENATE: (a) => cap(a.map(text).join("")),
  TEXTJOIN: (a) => {
    need(a, 3, 40);
    const skip = bool(a[1]);
    const parts = a.slice(2).flatMap(flat).map(text);
    return cap((skip ? parts.filter((p) => p !== "") : parts).join(text(a[0])));
  },
  SUBSTITUTE: (a) => {
    need(a, 3);
    const from = text(a[1]);
    return from ? cap(text(a[0]).split(from).join(text(a[2]))) : text(a[0]);
  },
  FIND: (a) => find(a, false),
  SEARCH: (a) => find(a, true),
  ROUND: (a) => (need(a, 2), roundTo(num(a[0]), num(a[1]), Math.round)),
  ROUNDUP: (a) => (need(a, 2), roundTo(num(a[0]), num(a[1]), Math.ceil)),
  ROUNDDOWN: (a) => (need(a, 2), roundTo(num(a[0]), num(a[1]), Math.floor)),
  INT: (a) => (need(a, 1), Math.floor(num(a[0]))),
  ABS: (a) => (need(a, 1), Math.abs(num(a[0]))),
  MOD: (a) => {
    need(a, 2);
    const [x, d] = [num(a[0]), num(a[1])];
    return d === 0 ? DIV : x - d * Math.floor(x / d);
  },
  DATE: (a) => (need(a, 3), toSerial(num(a[0]), num(a[1]), num(a[2]))),
  YEAR: (a) => (need(a, 1), fromSerial(num(a[0])).getUTCFullYear()),
  MONTH: (a) => (need(a, 1), fromSerial(num(a[0])).getUTCMonth() + 1),
  DAY: (a) => (need(a, 1), fromSerial(num(a[0])).getUTCDate()),
  WEEKDAY: (a) => {
    need(a, 1, 2);
    const day = fromSerial(num(a[0])).getUTCDay();
    const type = a.length > 1 ? num(a[1]) : 1;
    return type === 1 ? day + 1 : type === 2 ? ((day + 6) % 7) + 1 : type === 3 ? (day + 6) % 7 : NUM;
  },
  EDATE: (a) => (need(a, 2), addMonths(num(a[0]), num(a[1])).same),
  EOMONTH: (a) => (need(a, 2), addMonths(num(a[0]), num(a[1])).end),
  DATEDIF: dateDif,
  PMT: (a) => {
    need(a, 3, 5);
    const [rate, n, pv, fv, type] = [0, 1, 2, 3, 4].map((i) => num(a[i]));
    if (!n) return NUM;
    if (!rate) return -(pv + fv) / n;
    const grow = (1 + rate) ** n;
    return (-rate * (pv * grow + fv)) / ((1 + rate * (type ? 1 : 0)) * (grow - 1));
  },
};
/** Evaluated lazily in the engine because they must not touch unused branches. */
export const LAZY_FUNCTIONS = ["IF", "IFS", "IFERROR", "IFNA"];
export const ALL_FUNCTIONS = [...Object.keys(FUNCTIONS), ...LAZY_FUNCTIONS].sort();
