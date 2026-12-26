import type { Exercise } from "@/content/types";
import { isErr } from "./functions";
import { grade } from "./grade";

export type Unfair = { code: "no-target" | "overlap" | "error" | "not-formula" | "requires" | "guessable"; cells: string[] };

/** Everything that would make an exercise impossible or too easy. Empty means it is ready. */
export function unfair(ex: Pick<Exercise, "cells" | "solution" | "requires" | "vary">): Unfair[] {
  const targets = Object.keys(ex.solution);
  if (!targets.length) return [{ code: "no-target", cells: [] }];
  const overlap = targets.filter((c) => ex.cells[c]);
  if (overlap.length) return [{ code: "overlap", cells: overlap }];
  const right = grade(ex, ex.solution);
  const out: Unfair[] = [];
  const pick = (code: Unfair["code"], test: (c: (typeof right.cells)[number]) => boolean) => {
    const cells = right.cells.filter(test).map((c) => c.cell);
    if (cells.length) out.push({ code, cells });
  };
  pick("error", (c) => isErr(c.expected));
  pick("not-formula", (c) => !isErr(c.expected) && !c.ok);
  if (right.missing.length) out.push({ code: "requires", cells: right.missing });
  if (out.length) return out;
  // Typing every result by hand, even hidden behind a cell reference, must fail.
  const typed = Object.fromEntries(right.cells.map(({ cell, expected: v }) => [cell, `=IF(A1=A1,${typeof v === "string" ? `"${v.replaceAll('"', '""')}"` : String(v)},0)`]));
  const fooled = grade({ ...ex, requires: [] }, typed).cells;
  if (!fooled.some((c) => c.reason === "static")) out.push({ code: "guessable", cells: targets });
  return out;
}
