import type { Cells, Formats } from "@/lib/sheet/engine";
import type { LabKind, LabState } from "@/lib/lab";
import type { ShortcutGroup } from "./shortcuts";
import type { Block, Course, Cover, Exercise, L, Lesson, Level, Question, TopicId } from "./types";

/** Short writers for sample content. Every text is [Indonesian, English]. */
export type T = [id: string, en: string];
export const tr = ([id, en]: T): L => ({ id, en });

/** One formula for many rows, "#" becomes the row number. */
export const down = (col: string, from: number, to: number, formula: string): Cells =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${col}${from + i}`, formula.replaceAll("#", String(from + i))]));

export function ex(
  id: string, fn: string, topic: TopicId, level: Level, title: T, story: T, task: T, cells: Cells, solution: Cells, hints: T[],
  more: { formats?: Formats; requires?: string[]; vary?: Cells; free?: boolean } = {},
): Exercise {
  return { id, fn, topic, level, title: tr(title), story: tr(story), task: tr(task), cells, solution, requires: [], hints: hints.map(tr), ...more };
}
export const read = (slug: string, minutes: number, title: T, blocks: Block[]): Lesson => ({ slug, minutes, title: tr(title), type: "read", blocks });
export const drill = (slug: string, minutes: number, title: T, exercise: string): Lesson => ({ slug, minutes, title: tr(title), type: "practice", exercise });
export const quiz = (slug: string, title: T, questions: Question[]): Lesson => ({ slug, minutes: 3, title: tr(title), type: "quiz", questions });
export const ask = (q: T, options: T[], answer: number, why: T): Question => ({ q: tr(q), options: options.map(tr), answer, why: tr(why) });
export const p = (...text: T): Block => ({ k: "p", text: tr(text) });
export const tip = (...text: T): Block => ({ k: "tip", text: tr(text) });
export const sheet = (cells: Cells, select: string, caption: T, formats?: Formats): Block => ({ k: "sheet", cells, select, caption: tr(caption), formats });
export const h = (...text: T): Block => ({ k: "h", text: tr(text) });
export const lab = (kind: LabKind, data: string, task: T, goal: LabState): Block => ({ k: "lab", lab: kind, data, task: tr(task), goal });
export const keys = (group: ShortcutGroup): Block => ({ k: "keys", group });
/** A course told in stages. The first stage is free. */
export const course = (slug: string, color: Cover, cover: string, title: T, summary: T, outcomes: T[], stages: [T, Lesson[]][]): Course => ({
  slug, kind: "course", color, cover, title: tr(title), summary: tr(summary), outcomes: outcomes.map(tr),
  modules: stages.map(([name, lessons], i) => ({ title: tr(name), ...(i ? {} : { free: true }), lessons })),
});
