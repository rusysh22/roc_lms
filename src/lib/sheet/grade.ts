import { evaluateSheet, literal, type Cells } from "./engine";
import { isErr, type Val } from "./functions";
import { functionsIn, tokenize } from "./parser";

export type Gradable = {
  cells: Cells;
  /** Target cell to the reference formula. */
  solution: Cells;
  requires: string[];
  /** Alternative source data. Defaults to scaling every number. */
  vary?: Cells;
};
export type CellReason = "empty" | "error" | "value" | "static";
export type CellResult = {
  cell: string;
  ok: boolean;
  reason?: CellReason;
  got: Val;
  expected: Val;
};
export type Grade = {
  ok: boolean;
  cells: CellResult[];
  missing: string[];
};

export function same(a: Val, b: Val) {
  if (isErr(a) || isErr(b)) return isErr(a) && isErr(b) && a.err === b.err;
  if (typeof a === "number" && typeof b === "number")
    return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  return a === b;
}

const readsCells = (raw: string) =>
  raw.startsWith("=") && tokenize(raw.slice(1), true).some((t) => t.t === "ref");

export function variedCells(ex: Gradable): Cells {
  if (ex.vary) return { ...ex.cells, ...ex.vary };
  return Object.fromEntries(
    Object.entries(ex.cells).map(([id, raw]) => {
      const v = raw.startsWith("=") ? null : literal(raw);
      // Order and whole numbers survive, so sorted lookup tables stay sorted.
      return [id, typeof v === "number" ? String(v * 3 + 7) : raw];
    }),
  );
}

export function grade(ex: Gradable, answer: Cells): Grade {
  // Source cells always win, so a changed question can never pass.
  const base = evaluateSheet({ ...answer, ...ex.cells });
  const key = evaluateSheet({ ...ex.cells, ...ex.solution });
  const varied = variedCells(ex);
  const base2 = evaluateSheet({ ...answer, ...varied });
  const key2 = evaluateSheet({ ...varied, ...ex.solution });
  const cells = Object.keys(ex.solution).map((cell): CellResult => {
    const got = base(cell);
    const expected = key(cell);
    let reason: CellReason | undefined;
    if (!answer[cell]) reason = "empty";
    else if (isErr(got) && !isErr(expected)) reason = "error";
    else if (!same(got, expected)) reason = "value";
    else if (!readsCells(answer[cell]) || !same(base2(cell), key2(cell)))
      reason = "static";
    return { cell, ok: !reason, reason, got, expected };
  });
  const used = new Set(Object.values(answer).flatMap(functionsIn));
  const missing = ex.requires.filter((name) => !used.has(name));
  return { ok: cells.every((c) => c.ok) && !missing.length, cells, missing };
}
