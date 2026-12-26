import type { L } from "./types";

export type Metric = "solved" | "cases" | "lessons" | "courses" | "studies" | "streak" | "level";
export type Badge = { id: string; metric: Metric; goal: number; title: L; about: L };

export const badges: Badge[] = [
  { id: "solved-1", metric: "solved", goal: 1, title: { id: "Rumus pertama", en: "First formula" }, about: { id: "Selesaikan 1 latihan", en: "Solve 1 exercise" } },
  { id: "solved-10", metric: "solved", goal: 10, title: { id: "Tangan mulai hafal", en: "Muscle memory" }, about: { id: "Selesaikan 10 latihan", en: "Solve 10 exercises" } },
  { id: "solved-25", metric: "solved", goal: 25, title: { id: "Penakluk lembar kerja", en: "Sheet tamer" }, about: { id: "Selesaikan 25 latihan", en: "Solve 25 exercises" } },
  { id: "cases-1", metric: "cases", goal: 1, title: { id: "Siap kerja", en: "Work ready" }, about: { id: "Selesaikan 1 kasus kerja", en: "Solve 1 work case" } },
  { id: "cases-4", metric: "cases", goal: 4, title: { id: "Andalan kantor", en: "Office go-to" }, about: { id: "Selesaikan 4 kasus kerja", en: "Solve 4 work cases" } },
  { id: "lessons-10", metric: "lessons", goal: 10, title: { id: "Rajin membaca", en: "Avid reader" }, about: { id: "Selesaikan 10 pelajaran", en: "Finish 10 lessons" } },
  { id: "courses-1", metric: "courses", goal: 1, title: { id: "Tamat satu kursus", en: "Course complete" }, about: { id: "Tamatkan 1 kursus", en: "Finish 1 course" } },
  { id: "courses-3", metric: "courses", goal: 3, title: { id: "Tamat tiga kursus", en: "Three courses" }, about: { id: "Tamatkan 3 kursus", en: "Finish 3 courses" } },
  { id: "studies-1", metric: "studies", goal: 1, title: { id: "Kasus terpecahkan", en: "Case closed" }, about: { id: "Tuntaskan 1 studi kasus", en: "Finish 1 case study" } },
  { id: "studies-5", metric: "studies", goal: 5, title: { id: "Konsultan Excel", en: "Excel consultant" }, about: { id: "Tuntaskan 5 studi kasus", en: "Finish 5 case studies" } },
  { id: "streak-3", metric: "streak", goal: 3, title: { id: "Tiga hari jalan", en: "Three in a row" }, about: { id: "Belajar 3 hari beruntun", en: "Learn 3 days in a row" } },
  { id: "streak-7", metric: "streak", goal: 7, title: { id: "Seminggu penuh", en: "Full week" }, about: { id: "Belajar 7 hari beruntun", en: "Learn 7 days in a row" } },
  { id: "streak-30", metric: "streak", goal: 30, title: { id: "Sudah jadi kebiasaan", en: "Second nature" }, about: { id: "Belajar 30 hari beruntun", en: "Learn 30 days in a row" } },
  { id: "level-5", metric: "level", goal: 5, title: { id: "Level lima", en: "Level five" }, about: { id: "Capai level 5", en: "Reach level 5" } },
];
