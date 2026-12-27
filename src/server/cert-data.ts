import "server-only";
import type { Program, Signer } from "@/content/certificates";
import { courseMinutes, lessonsOf, type Course } from "@/content/types";
import type { CertData } from "@/lib/certificate";
import type { Catalog } from "./catalog";
import type { Snapshot } from "./progress";

/** What a certificate says about a course on the day it is issued. */
export function dataOfCourse(course: Course, signer: Signer | null): CertData {
  const list = lessonsOf(course);
  return { kind: "course", tier: "emerald", title: course.title, about: null, skills: course.outcomes, lessons: list.length, practices: list.filter((x) => x.lesson.type === "practice").length, minutes: courseMinutes(course), signer };
}
/** A milestone counts everything the learner has finished so far. */
export function dataOfProgram(p: Program, catalog: Catalog, s: Snapshot): CertData {
  const done = catalog.all.filter((c) => s.finished.includes(c.slug));
  return { kind: "program", tier: p.tier, title: p.title, about: p.about, skills: done.map((c) => c.title), lessons: s.metrics.lessons, practices: s.solved.size, minutes: done.reduce((sum, c) => sum + courseMinutes(c), 0), signer: catalog.signer };
}
