import type { Metric } from "./badges";
import type { L } from "./types";

/** Paper and metal of a certificate. Courses always use emerald. */
export const certTiers = ["silver", "gold", "black"] as const;
export type CertTier = (typeof certTiers)[number] | "emerald";
/** What a milestone can count. Points and streaks stay out, because a certificate speaks about skill. */
export const certMetrics = ["courses", "studies", "solved", "lessons"] as const satisfies readonly Metric[];
export type CertMetric = (typeof certMetrics)[number];
export type Need = { metric: CertMetric; goal: number };
/** A certificate for a milestone instead of one course. */
export type Program = {
  /** Never changes, because issued certificates point to it. */
  id: string;
  on: boolean;
  tier: (typeof certTiers)[number];
  title: L;
  /** What the holder can do. Printed under the title. */
  about: L;
  needs: Need[];
  /** Courses or case studies that must be finished, by slug. */
  courses: string[];
};
/** Who signs. `sign` is a drawing made of M and L steps in a box of 300 by 100. */
export type Signer = { name: string; role: L; sign: string };

/** Used until the owner saves their own. */
export const basePrograms: Program[] = [
  {
    id: "praktisi", on: true, tier: "silver", courses: [],
    title: { id: "Praktisi Excel", en: "Excel Practitioner" },
    about: { id: "Menguasai rumus dan pengolahan data untuk pekerjaan sehari-hari.", en: "Skilled in formulas and data work for everyday tasks." },
    needs: [{ metric: "courses", goal: 3 }, { metric: "solved", goal: 30 }],
  },
  {
    id: "analis", on: true, tier: "gold", courses: [],
    title: { id: "Analis Data Excel", en: "Excel Data Analyst" },
    about: { id: "Mampu mengolah, merangkum, dan menyajikan data untuk mengambil keputusan.", en: "Able to prepare, summarise, and present data for decisions." },
    needs: [{ metric: "courses", goal: 8 }, { metric: "studies", goal: 2 }, { metric: "solved", goal: 60 }],
  },
  {
    id: "master", on: true, tier: "black", courses: [],
    title: { id: "Master Excel", en: "Excel Master" },
    about: { id: "Menuntaskan hampir seluruh materi dan memecahkan kasus kerja nyata.", en: "Finished nearly all of the material and solved real work cases." },
    needs: [{ metric: "courses", goal: 12 }, { metric: "studies", goal: 4 }, { metric: "solved", goal: 80 }],
  },
];
export const programKey = (id: string) => `program:${id}`;
