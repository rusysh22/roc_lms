import type { Billing } from "@/lib/billing";
import type { Program, Signer } from "./certificates";
import type { Crest } from "./crests";
import type { LabKind, LabState } from "@/lib/lab";
import type { SeasonData } from "./seasons";
import type { Cells, Formats } from "@/lib/sheet/engine";

export const locales = ["id", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: string): v is Locale =>
  (locales as readonly string[]).includes(v);
export type L = Record<Locale, string>;

export type Level = "easy" | "medium" | "hard" | "case";
export const levelPoints: Record<Level, number> = {
  easy: 10,
  medium: 20,
  hard: 30,
  case: 50,
};

export type Exercise = {
  id: string;
  /** Function drilled, or "CASE" for a work case. */
  fn: string;
  topic: TopicId;
  level: Level;
  free?: boolean;
  title: L;
  story: L;
  task: L;
  cells: Cells;
  formats?: Formats;
  solution: Cells;
  requires: string[];
  vary?: Cells;
  hints: L[];
};

export const topicIds = [
  "basic",
  "stats",
  "conditional",
  "logic",
  "lookup",
  "text",
  "numdate",
] as const;
export type TopicId = (typeof topicIds)[number];

export type Block =
  | { k: "p"; text: L }
  | { k: "h"; text: L }
  | { k: "tip"; text: L }
  | { k: "video"; youtubeId: string; title: L }
  | { k: "sheet"; cells: Cells; formats?: Formats; caption: L; select?: string }
  /** A practice board. The goal holds the settings of a right answer. It gives no points, so the browser may know it. */
  | { k: "lab"; lab: LabKind; data: string; task: L; goal: LabState }
  /** A shortcut trainer for one group of src/content/shortcuts.ts. */
  | { k: "keys"; group: string };

export type Question = { q: L; options: L[]; answer: number; why: L };

export type Lesson = { slug: string; title: L; minutes: number } & (
  | { type: "read"; blocks: Block[] }
  | { type: "quiz"; questions: Question[] }
  | { type: "practice"; exercise: string }
);
export type Module = { title: L; free?: boolean; lessons: Lesson[] };
/** Solid cover colours, defined as tokens in globals.css. */
export const covers = ["green", "forest", "blue", "amber", "red", "teal"] as const;
export type Cover = (typeof covers)[number];
export type Course = {
  slug: string;
  /** A case study is one job told in stages. It gives points but no certificate. */
  kind: "course" | "case";
  color: Cover;
  /** Short formula printed on the cover. */
  cover: string;
  title: L;
  summary: L;
  outcomes: L[];
  modules: Module[];
  /** The ninja badge for finishing. Without one, crestOf() picks it. */
  badge?: Crest;
};

/** What the owner manages in the CMS besides content. */
/** A card on the learner's Home, written by the owner. */
export type Promo = { title: L; text: L; button: L; href: string; color: Cover };
/** Who may open a video, a session link, or a group. */
export const audiences = ["all", "member", "full"] as const;
export type Audience = (typeof audiences)[number];
/** Kind of content, named by the owner. Its id never changes. */
export type Category = { id: string; name: L };
/** One session from its announcement to its recording. A video without a schedule has no start. */
export type Talk = {
  slug: string;
  /** Id of a category. */
  kind: string;
  title: L;
  summary: L;
  about: L;
  speaker: string;
  role: L;
  color: Cover;
  /** Moment in ISO form, or empty. */
  start: string;
  minutes: number;
  who: Audience;
  /** Zoom, Meet, or any other room. Only sent to people who may join. */
  join: string;
  youtubeId: string;
  /** Moment the entry was made. Added by the catalog, never stored. */
  added?: string;
};
export const channelKinds = ["whatsapp", "telegram", "discord", "instagram", "facebook", "youtube", "tiktok", "threads", "x", "linkedin", "line", "slack", "signal", "link"] as const;
export type ChannelKind = (typeof channelKinds)[number];
export type Channel = { kind: ChannelKind; name: L; text: L; href: string; who: Audience };
export type Seller = { name: string; address: string; email: string; tax: string };
export type SiteData = {
  /** Languages learners can use. Without it, both. */
  languages?: Locale[];
  promos?: Promo[];
  season?: SeasonData;
  billing?: Billing;
  price: number;
  priceBefore: number;
  whatsapp: string;
  instructions: string;
  /** Printed on invoices. Without it, the name of the site. */
  seller?: Seller;
  /** Groups and channels on the community page. Saved on their own page of the studio. */
  community?: Channel[];
  /** Kinds of content. Without it, the ones in src/lib/talks.ts. */
  categories?: Category[];
  /** Certificates for milestones. Without it, the ones in src/content/certificates.ts. */
  programs?: Program[];
  signer?: Signer;
  privacy: L;
  terms: L;
};

/** Pure helpers for walking through a course. */
export const lessonsOf = (course: Course) =>
  course.modules.flatMap((m) => m.lessons.map((lesson) => ({ lesson, module: m })));
export const lessonKey = (course: string, lesson: string) => `${course}/${lesson}`;
export const courseMinutes = (course: Course) =>
  lessonsOf(course).reduce((sum, { lesson }) => sum + lesson.minutes, 0);

/** Builds cells from rows written as text: columns split by "|". */
export function table(rows: string, startRow = 1): Cells {
  const cells: Cells = {};
  rows
    .trim()
    .split("\n")
    .forEach((line, r) =>
      line.split("|").forEach((value, c) => {
        if (value !== "")
          cells[`${String.fromCharCode(65 + c)}${r + startRow}`] = value;
      }),
    );
  return cells;
}
/** Same format for a run of cells: span("B", 2, 5, "idr"). */
export function span<T>(cols: string, from: number, to: number, value: T) {
  const out: Record<string, T> = {};
  for (const col of cols)
    for (let r = from; r <= to; r++) out[`${col}${r}`] = value;
  return out;
}
