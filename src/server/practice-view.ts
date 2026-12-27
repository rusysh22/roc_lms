import "server-only";
import type { PublicExercise, Saved } from "@/components/practice";
import { functionDocs, syntax } from "@/content/functions";
import type { Exercise } from "@/content/types";
import type { Cells } from "@/lib/sheet/engine";
import { db } from "./db";

/** Splits an exercise into what the browser may see. */
export async function practiceView(ex: Exercise, userId: string | undefined) {
  const { solution, hints, vary: _vary, ...open } = ex;
  const exercise: PublicExercise = { ...open, targets: Object.keys(solution), hintCount: hints.length, needs: ex.requires.map((name) => ({ name, what: functionDocs.find((d) => d.name === name)?.what ?? { id: "", en: "" }, syntax: syntax[name] ?? "" })) };
  const row = userId
    ? await db().practiceProgress.findUnique({ where: { userId_exerciseId: { userId, exerciseId: ex.id } } })
    : null;
  const saved: Saved | null = row && {
    answer: (row.answer ?? {}) as Cells,
    attempts: row.attempts,
    hints: hints.slice(0, row.hintsOpened),
    solved: Boolean(row.solvedAt),
    seen: row.solutionSeen,
  };
  return { exercise, saved };
}
