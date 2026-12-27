import type { Course, L } from "./types";

/** Ranks from the first steps to mastery. Colours live under [data-tier] in globals.css. */
export const tiers = ["genin", "chunin", "jonin", "sensei"] as const;
export type Tier = (typeof tiers)[number];
export const charms = ["kunai", "shuriken", "scroll", "katana", "fan", "mask", "moon", "torii", "kasa", "sai"] as const;
export type Charm = (typeof charms)[number];
export type Crest = { tier: Tier; charm: Charm; name: L };

const crest = (tier: Tier, charm: Charm, id: string, en: string): Crest => ({ tier, charm, name: { id, en } });
/** Crests of the sample content. The owner can change each of them in the editor. */
const known: Record<string, Crest> = {
  "excel-dari-nol": crest("genin", "kunai", "Pemegang Kunai Pertama", "First Kunai"),
  "rapikan-data": crest("genin", "fan", "Penyapu Data", "Data Sweeper"),
  "fitur-utama": crest("genin", "kasa", "Pengelana Lembar Kerja", "Sheet Wanderer"),
  "jurus-keyboard": crest("genin", "shuriken", "Jari Kilat", "Swift Fingers"),
  "logika-dan-pencarian": crest("chunin", "katana", "Pembelah Pilihan", "Choice Cutter"),
  "rekap-dan-laporan": crest("chunin", "scroll", "Penulis Gulungan", "Scroll Keeper"),
  "keuangan-usaha": crest("chunin", "torii", "Penjaga Gerbang Kas", "Cash Gatekeeper"),
  "excel-untuk-hr": crest("chunin", "mask", "Pembaca Wajah Tim", "Team Reader"),
  "toko-online": crest("chunin", "moon", "Penjaga Toko Malam", "Night Shopkeeper"),
  "format-bersyarat": crest("chunin", "fan", "Pengendali Warna", "Colour Bender"),
  "grafik": crest("chunin", "sai", "Pelukis Angka", "Number Painter"),
  "pencarian-lanjutan": crest("jonin", "shuriken", "Pelacak Bayangan", "Shadow Tracker"),
  "pivot-table": crest("jonin", "katana", "Pemutar Data", "Data Turner"),
  "dashboard-interaktif": crest("jonin", "torii", "Arsitek Dashboard", "Dashboard Architect"),
  "kafe-senja": crest("genin", "moon", "Mata Kafe Senja", "Eye of the Cafe"),
  "gudang-sibuk": crest("chunin", "sai", "Penakluk Gudang", "Warehouse Tamer"),
  "gaji-akhir-bulan": crest("chunin", "scroll", "Penjaga Slip Gaji", "Payslip Guardian"),
  "konser-kampus": crest("genin", "fan", "Pengatur Panggung", "Stage Master"),
  "saring-kandidat": crest("jonin", "mask", "Pemburu Bakat", "Talent Hunter"),
  "excel-expert": crest("sensei", "mask", "Sensei Rumus", "Formula Sensei"),
};

/** Courses without a chosen crest still get a steady one of their own. */
export function crestOf(course: Pick<Course, "slug" | "kind" | "title" | "badge">): Crest {
  const set = course.badge ?? known[course.slug];
  if (set) return set.name.id ? set : { ...set, name: course.title };
  const n = [...course.slug].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { tier: course.kind === "case" ? "chunin" : "genin", charm: charms[n % charms.length], name: course.title };
}
export const crestCode = (c: Crest) => `${c.tier} ${c.charm}`.toUpperCase();
/** Id of the badge row that a finished course creates. */
export const crestId = (slug: string) => `course:${slug}`;
