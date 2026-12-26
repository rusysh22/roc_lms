import {
  FUNCTIONS,
  Raise,
  bool,
  compare,
  err,
  fromSerial,
  isErr,
  isGrid,
  num,
  scalar,
  text,
  toSerial,
  type Arg,
  type Val,
} from "./functions";
import { addr, parseFormula, type Node } from "./parser";

export type Cells = Record<string, string>;
export type Format = "idr" | "num" | "pct" | "date";
export type Formats = Record<string, Format>;

/** Turns what a person typed into a value. Formulas are handled elsewhere. */
export function literal(raw: string): Val {
  const s = raw.trim();
  if (raw === "") return null;
  if (raw.startsWith("'")) return raw.slice(1);
  if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  if (/^[-+]?\d+,\d+$/.test(s)) return Number(s.replace(",", "."));
  if (/^[-+]?\d+([.,]\d+)?%$/.test(s))
    return Number(s.slice(0, -1).replace(",", ".")) / 100;
  if (/^(true|false)$/i.test(s)) return s.toLowerCase() === "true";
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (date) return toSerial(+date[1], +date[2], +date[3]);
  return raw;
}

export function evaluateSheet(cells: Cells) {
  const cache = new Map<string, Val>();
  const busy = new Set<string>();

  function get(id: string): Val {
    const known = cache.get(id);
    if (known !== undefined) return known;
    const raw = cells[id];
    if (raw === undefined || raw === "") return null;
    if (!raw.startsWith("=") || raw.length === 1) {
      const v = literal(raw);
      cache.set(id, v);
      return v;
    }
    if (busy.has(id)) return err("#CIRC!");
    busy.add(id);
    let v: Val;
    try {
      const node = parseFormula(raw.slice(1));
      const result = scalar(run(node));
      v = result === null ? 0 : result;
      if (typeof v === "number" && !Number.isFinite(v)) v = err("#NUM!");
    } catch (e) {
      v = e instanceof Raise ? e.value : err("#ERROR!");
    }
    busy.delete(id);
    cache.set(id, v);
    return v;
  }

  function run(node: Node | null): Arg {
    if (!node) return null;
    switch (node.k) {
      case "num":
      case "str":
      case "bool":
        return node.v;
      case "ref":
        return get(addr(node.c, node.r));
      case "range": {
        const grid: Val[][] = [];
        for (let r = node.r1; r <= node.r2; r++) {
          const row: Val[] = [];
          for (let c = node.c1; c <= node.c2; c++) row.push(get(addr(c, r)));
          grid.push(row);
        }
        return { grid };
      }
      case "un": {
        const n = num(run(node.a));
        return node.op === "-" ? -n : node.op === "%" ? n / 100 : n;
      }
      case "bin": {
        const a = scalar(run(node.a));
        const b = scalar(run(node.b));
        if (node.op === "&") return text(a) + text(b);
        if (/[=<>]/.test(node.op)) {
          const d = compare(a, b);
          return {
            "=": d === 0,
            "<>": d !== 0,
            "<": d < 0,
            ">": d > 0,
            "<=": d <= 0,
            ">=": d >= 0,
          }[node.op]!;
        }
        const [x, y] = [num(a), num(b)];
        if (node.op === "+") return x + y;
        if (node.op === "-") return x - y;
        if (node.op === "*") return x * y;
        if (node.op === "/") return y === 0 ? err("#DIV/0!") : x / y;
        return x ** y;
      }
      case "call":
        return call(node.name, node.args);
    }
  }

  function safe(node: Node | null): Arg {
    try {
      return run(node);
    } catch (e) {
      if (e instanceof Raise) return e.value;
      throw e;
    }
  }

  function call(name: string, args: (Node | null)[]): Arg {
    if (name === "IF") {
      if (args.length < 2 || args.length > 3) return err("#ARGS!");
      if (bool(run(args[0]))) return run(args[1]);
      return args.length > 2 ? run(args[2]) : false;
    }
    if (name === "IFS") {
      if (!args.length || args.length % 2) return err("#ARGS!");
      for (let i = 0; i < args.length; i += 2)
        if (bool(run(args[i]))) return run(args[i + 1]);
      return err("#N/A");
    }
    if (name === "IFERROR" || name === "IFNA") {
      if (args.length !== 2) return err("#ARGS!");
      const a = safe(args[0]);
      const v = isGrid(a) ? scalar(a) : a;
      const caught = isErr(v) && (name === "IFERROR" || v.err === "#N/A");
      return caught ? run(args[1]) : v;
    }
    const fn = Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : null;
    if (!fn) return err("#NAME?");
    // An error passed as a plain value wins, except where counting ignores it.
    const values = args.map((a) => safe(a));
    if (name !== "COUNT" && name !== "COUNTA") {
      const bad = values.find(isErr);
      if (bad) return bad;
    }
    return fn(values);
  }

  return get;
}

export function formatValue(v: Val, format: Format | undefined, locale: string) {
  if (v === null) return "";
  if (isErr(v)) return v.err;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") return v;
  const tag = locale === "id" ? "id-ID" : "en-US";
  if (format === "date")
    return fromSerial(v).toLocaleDateString(tag, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  if (format === "pct")
    return `${(v * 100).toLocaleString(tag, { maximumFractionDigits: 1 })}%`;
  if (format === "idr")
    return `Rp${v.toLocaleString(tag, { maximumFractionDigits: 0 })}`;
  return v.toLocaleString(tag, {
    maximumFractionDigits: 4,
    useGrouping: format === "num",
  });
}
