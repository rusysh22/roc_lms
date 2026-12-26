export type Node =
  | { k: "num"; v: number }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "ref"; c: number; r: number }
  | { k: "range"; c1: number; r1: number; c2: number; r2: number }
  | { k: "un"; op: "-" | "+" | "%"; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "call"; name: string; args: (Node | null)[] };

export type Token = {
  t: "num" | "str" | "ref" | "name" | "op" | "sep" | "open" | "close";
  s: string;
  from: number;
  to: number;
};

export const MAX_ROWS = 200;
export const MAX_COLS = 26;

export class FormulaError extends Error {}

const REF = /^\$?([A-Za-z])\$?([1-9]\d{0,2})(?![A-Za-z0-9_(])/;
const COLUMN_RANGE = /^\$?([A-Za-z]):\$?([A-Za-z])(?![A-Za-z0-9_($])/;

export const colName = (c: number) => String.fromCharCode(65 + c);
export const addr = (c: number, r: number) => `${colName(c)}${r + 1}`;
export function parseAddr(a: string) {
  const m = /^\$?([A-Za-z])\$?([1-9]\d{0,2})$/.exec(a);
  if (!m) return null;
  return { c: m[1].toUpperCase().charCodeAt(0) - 65, r: Number(m[2]) - 1 };
}

/** Lexes a formula body (without the leading "="). Lenient mode never throws. */
export function tokenize(src: string, lenient = false): Token[] {
  const out: Token[] = [];
  let i = 0;
  const push = (t: Token["t"], length: number) => {
    out.push({ t, s: src.slice(i, i + length), from: i, to: i + length });
    i += length;
  };
  while (i < src.length) {
    const rest = src.slice(i);
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"') {
      const m = /^"(?:[^"]|"")*"/.exec(rest);
      if (!m) {
        if (!lenient) throw new FormulaError("quote");
        push("str", rest.length);
        continue;
      }
      push("str", m[0].length);
      continue;
    }
    let m = COLUMN_RANGE.exec(rest) ?? REF.exec(rest);
    if (m) {
      push("ref", m[0].length);
      continue;
    }
    if ((m = /^(\d+(\.\d*)?|\.\d+)/.exec(rest))) {
      push("num", m[0].length);
      continue;
    }
    if ((m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest))) {
      push("name", m[0].length);
      continue;
    }
    if ((m = /^(<>|<=|>=|[-+*/^&=<>%:])/.exec(rest))) {
      push("op", m[0].length);
      continue;
    }
    if (ch === "," || ch === ";") push("sep", 1);
    else if (ch === "(") push("open", 1);
    else if (ch === ")") push("close", 1);
    else if (lenient) i++;
    else throw new FormulaError("char");
  }
  return out;
}

export function parseFormula(src: string): Node {
  const toks = tokenize(src);
  let p = 0;
  const isOp = (...ops: string[]) =>
    toks[p]?.t === "op" && ops.includes(toks[p].s);

  function binary(next: () => Node, ...ops: string[]): Node {
    let a = next();
    while (isOp(...ops)) {
      const op = toks[p++].s;
      a = { k: "bin", op, a, b: next() };
    }
    return a;
  }
  const compare = (): Node =>
    binary(concat, "=", "<>", "<", ">", "<=", ">=");
  const concat = () => binary(sum, "&");
  const sum = () => binary(product, "+", "-");
  const product = () => binary(power, "*", "/");
  const power = () => binary(unary, "^");
  function unary(): Node {
    if (isOp("-", "+")) {
      const op = toks[p++].s as "-" | "+";
      return { k: "un", op, a: unary() };
    }
    let a = primary();
    while (isOp("%")) {
      p++;
      a = { k: "un", op: "%", a };
    }
    return a;
  }
  function primary(): Node {
    const t = toks[p++];
    if (!t) throw new FormulaError("end");
    if (t.t === "num") return { k: "num", v: Number(t.s) };
    if (t.t === "str")
      return { k: "str", v: t.s.slice(1, -1).replaceAll('""', '"') };
    if (t.t === "open") {
      const inner = compare();
      if (toks[p++]?.t !== "close") throw new FormulaError("paren");
      return inner;
    }
    if (t.t === "ref") {
      const column = /^\$?([A-Za-z]):\$?([A-Za-z])$/.exec(t.s);
      if (column) {
        const [a, b] = [column[1], column[2]].map(
          (x) => x.toUpperCase().charCodeAt(0) - 65,
        );
        return {
          k: "range",
          c1: Math.min(a, b),
          c2: Math.max(a, b),
          r1: 0,
          r2: MAX_ROWS - 1,
        };
      }
      const a = parseAddr(t.s)!;
      if (a.r >= MAX_ROWS) throw new FormulaError("ref");
      if (isOp(":")) {
        p++;
        const b = toks[p]?.t === "ref" ? parseAddr(toks[p++].s) : null;
        if (!b || b.r >= MAX_ROWS) throw new FormulaError("ref");
        return {
          k: "range",
          c1: Math.min(a.c, b.c),
          c2: Math.max(a.c, b.c),
          r1: Math.min(a.r, b.r),
          r2: Math.max(a.r, b.r),
        };
      }
      return { k: "ref", ...a };
    }
    if (t.t === "name") {
      const name = t.s.toUpperCase();
      if (toks[p]?.t !== "open") {
        if (name === "TRUE" || name === "FALSE")
          return { k: "bool", v: name === "TRUE" };
        throw new FormulaError("name");
      }
      p++;
      const args: (Node | null)[] = [];
      if (toks[p]?.t === "close") {
        p++;
        return { k: "call", name, args };
      }
      for (;;) {
        args.push(
          toks[p]?.t === "sep" || toks[p]?.t === "close" ? null : compare(),
        );
        const end = toks[p++];
        if (end?.t === "close") break;
        if (end?.t !== "sep") throw new FormulaError("paren");
      }
      return { k: "call", name, args };
    }
    throw new FormulaError("syntax");
  }
  const node = compare();
  if (p < toks.length) throw new FormulaError("syntax");
  return node;
}

/** Function names used in a formula, upper case. */
export function functionsIn(raw: string): string[] {
  if (!raw.startsWith("=")) return [];
  const toks = tokenize(raw.slice(1), true);
  return toks
    .filter((t, i) => t.t === "name" && toks[i + 1]?.t === "open")
    .map((t) => t.s.toUpperCase());
}

/** Moves relative references the way Excel does on copy or fill. */
export function shiftFormula(raw: string, dc: number, dr: number): string {
  if (!raw.startsWith("=")) return raw;
  const body = raw.slice(1);
  let out = "=";
  let last = 0;
  for (const t of tokenize(body, true)) {
    if (t.t !== "ref") continue;
    out += body.slice(last, t.from);
    out += t.s.replace(
      /(\$?)([A-Za-z])(?:(\$?)(\d+))?/g,
      (_, fixC: string, col: string, fixR = "", row?: string) => {
        const c = col.toUpperCase().charCodeAt(0) - 65 + (fixC ? 0 : dc);
        if (c < 0 || c >= MAX_COLS) return "#REF!";
        if (row === undefined) return `${fixC}${colName(c)}`;
        const r = Number(row) + (fixR ? 0 : dr);
        return r < 1 ? "#REF!" : `${fixC}${colName(c)}${fixR}${r}`;
      },
    );
    last = t.to;
  }
  return out + body.slice(last);
}
