import { z } from "zod";
import type { L } from "./types";

type Ask = { title: L; short: L; options: Record<string, L> };
const o = (id: string, en: string): L => ({ id, en });
/** Optional questions for learners. The owner sees the answers per person and as a market overview. Keys never change. */
export const asks = {
  job: { title: o("Apa kesibukanmu sekarang?", "What do you do right now?"), short: o("Kesibukan", "Occupation"), options: {
    student: o("Pelajar atau mahasiswa", "Student"), seeker: o("Mencari kerja", "Looking for a job"), staff: o("Staf atau admin", "Staff or admin"), analyst: o("Analis atau keuangan", "Analyst or finance"), lead: o("Supervisor atau manajer", "Supervisor or manager"),
    owner: o("Punya usaha sendiri", "Running a business"), teacher: o("Guru atau dosen", "Teacher or lecturer"), freelance: o("Pekerja lepas", "Freelancer"), other: o("Lainnya", "Something else"),
  } },
  industry: { title: o("Bidang apa yang kamu tekuni?", "Which field are you in?"), short: o("Bidang", "Field"), options: {
    trade: o("Perdagangan dan toko", "Trade and retail"), factory: o("Pabrik dan produksi", "Manufacturing"), finance: o("Keuangan dan pajak", "Finance and tax"), logistics: o("Gudang dan logistik", "Warehouse and logistics"), health: o("Kesehatan", "Healthcare"),
    education: o("Pendidikan", "Education"), public: o("Pemerintahan", "Government"), tech: o("Teknologi", "Technology"), food: o("Kuliner dan wisata", "Food and travel"), other: o("Lainnya", "Something else"),
  } },
  goal: { title: o("Apa yang ingin kamu capai?", "What do you want to achieve?"), short: o("Tujuan", "Goal"), options: {
    faster: o("Kerja lebih cepat", "Work faster"), hired: o("Lolos tes kerja", "Pass a job test"), promoted: o("Naik jabatan", "Get promoted"), business: o("Merapikan usaha", "Run my business better"), study: o("Tugas kuliah atau sekolah", "School or college work"), curious: o("Menambah ilmu", "Learn something new"),
  } },
  level: { title: o("Seberapa akrab kamu dengan Excel?", "How well do you know Excel?"), short: o("Pengalaman Excel", "Excel experience"), options: {
    zero: o("Baru mulai", "Just starting"), basic: o("Bisa rumus dasar", "Know basic formulas"), daily: o("Pakai tiap hari", "Use it every day"), expert: o("Sudah mahir", "Already skilled"),
  } },
  age: { title: o("Berapa usiamu?", "How old are you?"), short: o("Usia", "Age"), options: {
    u18: o("Di bawah 18", "Under 18"), a18: o("18 sampai 24", "18 to 24"), a25: o("25 sampai 34", "25 to 34"), a35: o("35 sampai 44", "35 to 44"), a45: o("45 ke atas", "45 and over"),
  } },
  source: { title: o("Dari mana kamu tahu kami?", "How did you hear about us?"), short: o("Tahu dari", "Heard from"), options: {
    instagram: o("Instagram", "Instagram"), tiktok: o("TikTok", "TikTok"), youtube: o("YouTube", "YouTube"), google: o("Pencarian Google", "Google search"), friend: o("Teman atau rekan kerja", "Friend or colleague"), whatsapp: o("Grup WhatsApp", "WhatsApp group"), other: o("Lainnya", "Something else"),
  } },
} satisfies Record<string, Ask>;
export type AskKey = keyof typeof asks;
export const askKeys = Object.keys(asks) as AskKey[];
export const answerName = (key: AskKey, value: string): L | undefined => (asks[key].options as Record<string, L>)[value];

export type About = Partial<Record<AskKey, string>> & { city?: string; phone?: string; contact?: boolean; skip?: boolean };

/** 0812 3456 7890 and +62 812 3456 7890 become 6281234567890. Null when it cannot be a number. */
export function cleanPhone(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^0/, "62");
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
}
const pick = (key: AskKey) => z.string().refine((v) => v === "" || Boolean(answerName(key, v)));
export const aboutShape = z.object({
  ...(Object.fromEntries(askKeys.map((k) => [k, pick(k)])) as Record<AskKey, ReturnType<typeof pick>>),
  city: z.string().trim().max(60), phone: z.string().trim().max(24).refine((v) => v === "" || cleanPhone(v) !== null), contact: z.boolean(), skip: z.boolean(),
}).partial();

/** Joins new answers with earlier ones. Empty answers disappear, and a number is only kept with consent. */
export function joinAbout(old: About, next: z.infer<typeof aboutShape>): About {
  const all: About = { ...old, ...next };
  if (all.phone) all.phone = cleanPhone(all.phone) ?? "";
  if (!all.contact) delete all.phone;
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v)) as About;
}
/** Reads the stored value. Anything unknown is left out. */
export function aboutOf(value: unknown): About {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter(([k, v]) => k in aboutShape.shape && v && aboutShape.safeParse({ [k]: v }).success)) as About;
}
