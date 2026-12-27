import { cms } from "@/i18n/cms";
import { messages } from "@/i18n/messages";
import { methods } from "@/lib/invoice";
import { labKeys, labKinds } from "@/lib/lab";
import { ALL_FUNCTIONS } from "@/lib/sheet/functions";
import { books, type DataKind, type Sheets } from "@/lib/workbook";
import { charms, tiers } from "./crests";
import { groupNames, shortcutGroups } from "./shortcuts";
import { covers, topicIds, type L, type Locale } from "./types";

const s = (id: string, en: string): L => ({ id, en });
/** What the guide sheet says, per kind of data. Only content gets a prompt for AI, people and payments never do. */
export const steps: Record<DataKind, L[]> = {
  exercises: [
    s("Isi sheet Soal, satu baris untuk satu soal.", "Fill in the Soal sheet, one row per exercise."),
    s("Kolom bertanda * wajib diisi. Kolom berbahasa Inggris boleh kosong.", "Columns marked * are required. English columns may stay empty."),
    s("Tekan Alt dan Enter untuk pindah baris di dalam sel.", "Press Alt and Enter for a new line inside a cell."),
    s("Kode yang sudah ada akan diperbarui. Kode baru dibuat sebagai draf, lalu kamu terbitkan sendiri.", "An existing code is updated. A new code becomes a draft that you publish yourself."),
    s("Baris contoh berkode contoh-soal selalu dilewati.", "The example row with the code contoh-soal is always skipped."),
    s("Jangan mengubah nama sheet dan nama kolom.", "Do not change the names of sheets and columns."),
  ],
  courses: [
    s("Isi sheet Kursus dulu, lalu Pelajaran, Isi, dan Kuis. Semuanya terhubung lewat kolom kursus dan pelajaran.", "Fill in Kursus first, then Pelajaran, Isi, and Kuis. The kursus and pelajaran columns connect them."),
    s("Urutan baris adalah urutan tampil.", "The order of the rows is the order on screen."),
    s("Kolom bertanda * wajib diisi. Kolom berbahasa Inggris boleh kosong.", "Columns marked * are required. English columns may stay empty."),
    s("Tekan Alt dan Enter untuk pindah baris di dalam sel.", "Press Alt and Enter for a new line inside a cell."),
    s("Kode yang sudah ada akan diperbarui. Kode baru dibuat sebagai draf, lalu kamu terbitkan sendiri.", "An existing code is updated. A new code becomes a draft that you publish yourself."),
    s("Pelajaran yang barisnya kamu hapus ikut hilang dari kursus itu. Kursus tanpa baris di sheet Pelajaran tidak kehilangan apa pun.", "A lesson whose row you delete disappears from that course. A course without rows in Pelajaran loses nothing."),
    s("Soal untuk pelajaran practice harus sudah ada di Bank soal. Impor soalnya lebih dulu.", "Exercises for practice lessons must already exist. Import those first."),
    s("Baris contoh berkode contoh-kursus selalu dilewati. Jangan mengubah nama sheet dan nama kolom.", "Example rows with the code contoh-kursus are always skipped. Do not change the names of sheets and columns."),
  ],
  learners: [
    s("Isi kolom akses, sampai, atau catatan. Kolom abu-abu hanya informasi dan tidak ikut dibaca.", "Fill in akses, sampai, or catatan. Grey columns are for information and are not read."),
    s("Kolom akses sengaja kosong supaya berkas lama tidak mencabut akses siapa pun.", "The akses column starts empty so an old file never removes access from anyone."),
    s("Email yang belum terdaftar dilaporkan dan dilewati. Akun pemilik tidak pernah berubah.", "Emails that are not registered are reported and skipped. Owner accounts never change."),
    s("Berkas ini berisi data pribadi peserta. Simpan baik-baik dan jangan unggah ke layanan AI.", "This file holds personal data. Keep it safe and do not upload it to an AI service."),
  ],
  orders: [
    s("Isi kolom keputusan dengan paid atau rejected untuk pesanan yang masih PENDING.", "Put paid or rejected in keputusan for orders that are still PENDING."),
    s("Pesanan yang sudah diputuskan tidak berubah lagi.", "Orders that were already decided do not change."),
    s("Cek mutasi rekening sebelum mengisi paid, karena akses peserta langsung terbuka.", "Check your bank statement before writing paid, because access opens at once."),
    s("Berkas ini berisi data pribadi peserta. Simpan baik-baik dan jangan unggah ke layanan AI.", "This file holds personal data. Keep it safe and do not upload it to an AI service."),
  ],
};

export const prompts: Partial<Record<DataKind, L>> = {
  exercises: s(
    "Kamu penulis soal Excel untuk pekerja Indonesia. Baca sheet Panduan dan Pilihan di berkas ini, lalu tambahkan 10 soal baru ke sheet Soal dengan topik [TULIS TOPIK]. Pakai baris contoh sebagai pola. Pakai hanya nilai yang ada di sheet Pilihan. Setiap kunci harus berupa rumus yang membaca sel di kolom tabel, dan sel kunci tidak boleh ada di tabel. Hasil rumus harus berubah saat angka di tabel diubah. Cerita singkat dan nyata, tugas menyebut sel dengan tanda `. Tulis 2 atau 3 petunjuk yang makin jelas tanpa membocorkan rumus lengkap di petunjuk pertama. Isi juga kolom bahasa Inggris. Jangan ubah nama sheet, nama kolom, dan kode yang sudah ada. Kembalikan berkas .xlsx.",
    "You write Excel exercises for people at work. Read the Panduan and Pilihan sheets in this file, then add 10 new exercises to the Soal sheet about [WRITE THE TOPIC]. Follow the example row. Use only values listed in Pilihan. Every answer in kunci must be a formula that reads cells from tabel, and answer cells must not be in tabel. The result must change when the numbers in tabel change. Keep stories short and real, and put ` around cell addresses in the task. Write 2 or 3 hints that get clearer, without the full formula in the first one. Fill in both languages. Do not change sheet names, column names, or existing codes. Return an .xlsx file."),
  courses: s(
    "Kamu penyusun kursus Excel untuk pekerja Indonesia. Baca sheet Panduan dan Pilihan di berkas ini, lalu tambahkan satu kursus baru tentang [TULIS TEMA] dengan 3 bagian dan 9 pelajaran. Isi sheet Kursus, Pelajaran, Isi, dan Kuis, dan hubungkan lewat kode kursus dan pelajaran. Pakai baris contoh sebagai pola dan hanya nilai yang ada di sheet Pilihan. Pelajaran practice hanya boleh memakai kode soal yang tercantum di sheet Pilihan. Kalimat pendek, satu gagasan per blok, dan sertakan tabel atau papan latihan di setiap bacaan. Setiap kuis berisi 3 pertanyaan. Isi juga kolom bahasa Inggris. Jangan ubah nama sheet, nama kolom, dan kode yang sudah ada. Kembalikan berkas .xlsx.",
    "You design Excel courses for people at work. Read the Panduan and Pilihan sheets in this file, then add one new course about [WRITE THE THEME] with 3 parts and 9 lessons. Fill in Kursus, Pelajaran, Isi, and Kuis, connected by the course and lesson codes. Follow the example rows and use only values listed in Pilihan. Practice lessons may only use exercise codes listed in Pilihan. Use short sentences, one idea per block, and put a table or a practice board in every reading. Each quiz has 3 questions. Fill in both languages. Do not change sheet names, column names, or existing codes. Return an .xlsx file."),
};

/** Rows for the sheet "Pilihan": where a value is used, the value, and what it means. */
export function choices(kind: DataKind, l: Locale, exercises: { id: string; title: string }[]): [string, string, string][] {
  const [t, c] = [messages[l], cms[l]];
  const row = (col: string, keys: readonly string[], name: (k: string) => string = () => ""): [string, string, string][] => keys.map((k) => [col, k, name(k)]);
  const names = (map: unknown) => (k: string) => (map as Record<string, string>)[k] ?? "";
  const yes = row("ya / tidak", ["ya", "tidak"], (k) => ({ ya: s("Ya", "Yes"), tidak: s("Tidak", "No") })[k]![l]);
  const colour = { green: s("Hijau", "Green"), forest: s("Hijau tua", "Dark green"), blue: s("Biru", "Blue"), amber: s("Kuning tua", "Amber"), red: s("Merah", "Red"), teal: s("Biru kehijauan", "Teal") };
  const format = row("format", ["idr", "num", "pct", "date"], names(c.ex.formats));
  if (kind === "exercises") return [...row("topik", topicIds, names(t.topics)), ...row("tingkat", ["easy", "medium", "hard", "case"], names(t.levels)), ...yes, ...format, ...row("fungsi_wajib", ALL_FUNCTIONS)];
  if (kind === "courses") return [
    ...row("Kursus.jenis", ["course", "case"], (k) => (k === "course" ? c.nav.courses : c.nav.cases)), ...row("warna", covers, (k) => colour[k as keyof typeof colour][l]), ...row("lencana_tingkat", tiers, names(c.editor.tiers)), ...row("lencana_lambang", charms, names(c.editor.charms)),
    ...row("Pelajaran.jenis", ["read", "quiz", "practice"], names(c.editor.types)), ...row("Isi.jenis", ["p", "h", "tip", "sheet", "video", "lab", "keys"], names(c.editor.blocks)), ...yes, ...format,
    ...row("pengaturan (keys)", shortcutGroups, (k) => groupNames[k as keyof typeof groupNames].title[l]),
    ...labKinds.map((k): [string, string, string] => ["pengaturan (lab)", `jenis: ${k}`, `${c.editor.labKinds[k]}. ${s("Isian lain", "Other settings")[l]}: ${labKeys[k].join(", ")}`]),
    ...labHelp.map(([k, v]): [string, string, string] => ["pengaturan (lab)", k, v[l]]),
    ...exercises.map((e): [string, string, string] => ["soal", e.id, e.title]),
  ];
  if (kind === "learners") return yes;
  return [...row("keputusan", ["paid", "rejected"], (k) => (k === "paid" ? t.order.status.PAID : t.order.status.REJECTED)), ...row("cara_bayar", methods, names(t.invoice.methods))];
}
const labHelp: [string, L][] = [
  ["rows, cols, vals, slicer, label, value, field, sort", s("Nama kolom dari baris pertama data", "A column name from the first line of the data")],
  ["pick", s("Nilai yang dipilih di slicer", "The value picked in the slicer")],
  ["calc", s("sum, count, average, max, min", "sum, count, average, max, min")],
  ["show", s("pct untuk menampilkan persen", "pct to show percentages")],
  ["chart", s("column, bar, line, pie. Grafik di bawah pivot", "column, bar, line, pie. The chart below the pivot")],
  ["whole", s("row untuk mewarnai seluruh baris", "row to colour the whole row")],
  ["unique", s("Nama kolom yang duplikatnya dihapus", "The column whose duplicates are removed")],
  ["type", s("column, bar, line, pie", "column, bar, line, pie")],
  ["rule", s("gt, lt, between, contains, dup, top, above, bars, scale. Batasnya ditulis di a dan b", "gt, lt, between, contains, dup, top, above, bars, scale. Limits go in a and b")],
  ["color", s("green, amber, red", "green, amber, red")],
  ["op", s("is, contains, gt, lt. Pembandingnya ditulis di value", "is, contains, gt, lt. What to compare goes in value")],
  ["dir", s("asc, desc", "asc, desc")],
];

/** One worked example per content kind. Its code is always skipped on import. */
export const examples: Partial<Record<DataKind, Sheets>> = {
  exercises: { Soal: [{
    id: "contoh-soal", judul_id: "Total belanja kantor", judul_en: "Office spending total", topik: "basic", tingkat: "easy", gratis: "ya",
    cerita_id: "Rani mencatat belanja alat tulis minggu ini.", cerita_en: "Rani wrote down this week's stationery spending.", tugas_id: "Isi `B5` dengan total belanja.", tugas_en: "Fill `B5` with the total.",
    tabel: "A1: Barang\nB1: Harga\nA2: Kertas\nB2: 55000\nA3: Tinta\nB3: 120000\nA4: Map\nB4: 30000\nA5: Total", format: "B2: idr\nB3: idr\nB4: idr\nB5: idr", kunci: "B5: =SUM(B2:B4)", data_uji: "", fungsi_wajib: "SUM",
    petunjuk_id: "Pakai fungsi yang menjumlahkan rentang.\nRentangnya dari `B2` sampai `B4`.", petunjuk_en: "Use the function that adds up a range.\nThe range runs from `B2` to `B4`.",
  }] },
  courses: {
    Kursus: [{ kursus: "contoh-kursus", jenis: "course", judul_id: "SUM untuk pemula", judul_en: "SUM for beginners", ringkasan_id: "Menjumlahkan angka tanpa kalkulator.", ringkasan_en: "Add numbers without a calculator.", warna: "green", sampul: "=SUM(B2:B4)", dikuasai_id: "Menulis SUM\nMembaca rentang", dikuasai_en: "Write SUM\nRead a range", lencana_tingkat: "genin", lencana_lambang: "kunai", lencana_nama_id: "Penjumlah Pertama", lencana_nama_en: "First Adder" }],
    Pelajaran: [
      { kursus: "contoh-kursus", bagian_id: "Mulai", bagian_en: "Start", bagian_gratis: "ya", pelajaran: "kenal-sum", judul_id: "Kenalan dengan SUM", judul_en: "Meet SUM", jenis: "read", menit: "5" },
      { kursus: "contoh-kursus", bagian_id: "Mulai", bagian_en: "Start", bagian_gratis: "ya", pelajaran: "kuis-sum", judul_id: "Kuis singkat", judul_en: "Short quiz", jenis: "quiz", menit: "3" },
    ],
    Isi: [
      { kursus: "contoh-kursus", pelajaran: "kenal-sum", jenis: "p", teks_id: "`SUM` menjumlahkan semua angka dalam rentang.", teks_en: "`SUM` adds every number in a range." },
      { kursus: "contoh-kursus", pelajaran: "kenal-sum", jenis: "sheet", teks_id: "Sel `B4` berisi total.", teks_en: "Cell `B4` holds the total.", data: "A1: Barang\nB1: Jumlah\nA2: Kopi\nB2: 12\nA3: Teh\nB3: 8\nA4: Total\nB4: =SUM(B2:B3)", format: "B2: num", pengaturan: "B4" },
      { kursus: "contoh-kursus", pelajaran: "kenal-sum", jenis: "lab", teks_id: "Tampilkan jumlah omzet per kota.", teks_en: "Show the total sales per city.", data: "Kota | Omzet\nBandung | 120\nSolo | 80\nBandung | 60", pengaturan: "jenis: pivot\nrows: Kota\nvals: Omzet\ncalc: sum" },
      { kursus: "contoh-kursus", pelajaran: "kenal-sum", jenis: "video", teks_id: "SUM dalam 5 menit", teks_en: "SUM in 5 minutes", pengaturan: "https://youtu.be/KODE_VIDEO1" },
    ],
    Kuis: [{ kursus: "contoh-kursus", pelajaran: "kuis-sum", tanya_id: "Rumus mana yang menjumlahkan B2 sampai B4?", tanya_en: "Which formula adds B2 to B4?", pilihan_id: "=SUM(B2:B4)\n=SUM(B2,B4)\n=B2:B4", pilihan_en: "", jawaban: "1", alasan_id: "Titik dua berarti dari sel awal sampai sel akhir.", alasan_en: "A colon means from the first cell to the last." }],
  },
};
export const exampleCodes = ["contoh-soal", "contoh-kursus"];
export const sheetNames = (kind: DataKind) => Object.keys(books[kind]);
