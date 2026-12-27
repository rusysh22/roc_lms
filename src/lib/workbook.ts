import { charms, crestOf, tiers } from "@/content/crests";
import { shortcutGroups } from "@/content/shortcuts";
import { covers, topicIds, type Block, type Course, type Exercise, type L, type Lesson } from "@/content/types";
import { methods } from "./invoice";
import { labKinds } from "./lab";
import { lines, readCells, readFormats, readMap, readYes, writeMap } from "./sheet-text";

/** What each sheet of an import file looks like. Column names never change, because files people saved use them. */
export type Column = { key: string; width?: number; must?: true; options?: readonly string[]; info?: true; note: L };
export type Row = Record<string, string>;
export type Sheets = Record<string, Row[]>;
export const dataKinds = ["exercises", "courses", "learners", "orders"] as const;
export type DataKind = (typeof dataKinds)[number];
const yes = ["ya", "tidak"] as const;
const c = (key: string, id: string, en: string, more: Omit<Column, "key" | "note"> = {}): Column => ({ key, note: { id, en }, ...more });
const pair = (key: string, id: string, en: string, width: number, must?: true): Column[] => [c(`${key}_id`, id, en, { width, must }), c(`${key}_en`, "Versi Inggris. Boleh kosong.", "English version. May stay empty.", { width })];
export const lessonTypes = ["read", "quiz", "practice"] as const;
export const blockKinds = ["p", "h", "tip", "sheet", "video", "lab", "keys"] as const;

export const books: Record<DataKind, Record<string, Column[]>> = {
  exercises: {
    Soal: [
      c("id", "Kode unik, huruf kecil dan tanda hubung. Kode yang sudah ada akan diperbarui, kode baru menjadi draf.", "Unique code in lower case with hyphens. An existing code is updated, a new one becomes a draft.", { width: 26, must: true }),
      ...pair("judul", "Judul soal", "Title", 30, true),
      c("topik", "Kelompok soal", "Topic", { must: true, options: topicIds }), c("tingkat", "Tingkat kesulitan", "Difficulty", { must: true, options: ["easy", "medium", "hard", "case"] }), c("gratis", "Bisa dibuka tanpa akses penuh", "Open without full access", { options: yes }),
      ...pair("cerita", "Situasi singkat dari dunia kerja", "A short work situation", 40, true), ...pair("tugas", "Yang harus dikerjakan. Apit alamat sel dengan tanda `", "What to do. Put ` around cell addresses", 40, true),
      c("tabel", "Data yang dilihat peserta. Satu sel per baris, contoh B2: 45000", "The data learners see. One cell per line, for example B2: 45000", { width: 30, must: true }),
      c("format", "Format sel, contoh B2: idr. Pilihan: idr, num, pct, date", "Cell formats, for example B2: idr. Options: idr, num, pct, date", { width: 18 }),
      c("kunci", "Rumus jawaban, contoh B6: =SUM(B2:B5). Sel ini dinilai dan tidak boleh ada di tabel", "Answer formulas, for example B6: =SUM(B2:B5). These cells are graded and must not be in the table", { width: 34, must: true }),
      c("data_uji", "Boleh kosong. Nilai pengganti untuk menguji rumus, contoh B2: 99", "May stay empty. Replacement values that test the formula, for example B2: 99", { width: 22 }),
      c("fungsi_wajib", "Fungsi yang harus dipakai, pisahkan dengan koma", "Functions that must be used, separated by commas", { width: 20 }),
      ...pair("petunjuk", "Satu petunjuk per baris, paling banyak 6", "One hint per line, at most 6", 40, true),
      c("status", "Hanya informasi", "For information only", { info: true }),
    ],
  },
  courses: {
    Kursus: [
      c("kursus", "Kode unik, huruf kecil dan tanda hubung. Dipakai lagi di sheet lain.", "Unique code in lower case with hyphens. Used again in the other sheets.", { width: 26, must: true }),
      c("jenis", "course untuk kursus, case untuk studi kasus. Tidak berubah setelah dibuat", "course or case (case study). Fixed once created", { must: true, options: ["course", "case"] }),
      ...pair("judul", "Judul", "Title", 30, true), ...pair("ringkasan", "Satu kalimat", "One sentence", 40),
      c("warna", "Warna sampul", "Cover colour", { options: covers }), c("sampul", "Rumus pendek di sampul, contoh =SUM(A1:A9)", "Short formula on the cover, for example =SUM(A1:A9)", { width: 22 }),
      ...pair("dikuasai", "Hasil belajar, satu per baris", "Learning outcomes, one per line", 36),
      c("lencana_tingkat", "Tingkatan lencana", "Badge rank", { options: tiers }), c("lencana_lambang", "Lambang lencana", "Badge symbol", { options: charms }), ...pair("lencana_nama", "Nama lencana", "Badge name", 24),
      c("status", "Hanya informasi", "For information only", { info: true }),
    ],
    Pelajaran: [
      c("kursus", "Kode dari sheet Kursus", "Code from the Kursus sheet", { width: 26, must: true }), ...pair("bagian", "Nama bagian. Baris berurutan dengan nama sama masuk ke bagian yang sama", "Part name. Rows in a row with the same name join the same part", 26, true), c("bagian_gratis", "Bagian ini bisa dibuka gratis", "This part is free", { options: yes }),
      c("pelajaran", "Kode unik di dalam kursus", "Unique code inside the course", { width: 24, must: true }), ...pair("judul", "Judul pelajaran", "Lesson title", 32, true),
      c("jenis", "read bacaan, quiz kuis, practice latihan", "read, quiz, or practice", { must: true, options: lessonTypes }), c("menit", "Perkiraan waktu, 1 sampai 240", "Estimated minutes, 1 to 240", { must: true }), c("soal", "Untuk practice: kode soal dari Bank soal", "For practice: the exercise code", { width: 26 }),
    ],
    Isi: [
      c("kursus", "Kode dari sheet Kursus", "Code from the Kursus sheet", { width: 26, must: true }), c("pelajaran", "Kode pelajaran berjenis read", "Code of a read lesson", { width: 24, must: true }),
      c("jenis", "p teks, h judul, tip tips, sheet tabel, video, lab papan latihan, keys tombol pintas", "p text, h heading, tip, sheet table, video, lab practice board, keys shortcuts", { must: true, options: blockKinds }),
      ...pair("teks", "Isi teks, keterangan tabel, judul video, atau tugas papan", "Text, table caption, video title, or board task", 60),
      c("data", "sheet: satu sel per baris, contoh A1: Nama. lab: tabel dengan pemisah |", "sheet: one cell per line, for example A1: Name. lab: a table with | between columns", { width: 40 }),
      c("format", "Untuk sheet, contoh B2: idr", "For sheet, for example B2: idr", { width: 18 }),
      c("pengaturan", "sheet: sel terpilih. video: tautan YouTube. keys: kelompok tombol. lab: jenis dan jawaban, satu per baris, contoh jenis: pivot", "sheet: selected cell. video: YouTube link. keys: shortcut group. lab: kind and answer, one per line, for example jenis: pivot", { width: 34 }),
    ],
    Kuis: [
      c("kursus", "Kode dari sheet Kursus", "Code from the Kursus sheet", { width: 26, must: true }), c("pelajaran", "Kode pelajaran berjenis quiz", "Code of a quiz lesson", { width: 24, must: true }),
      ...pair("tanya", "Pertanyaan", "Question", 44, true), ...pair("pilihan", "Satu pilihan per baris, 2 sampai 6", "One option per line, 2 to 6", 34, true), c("jawaban", "Nomor pilihan yang benar, mulai dari 1", "Number of the right option, starting at 1", { must: true }), ...pair("alasan", "Penjelasan jawaban", "Why it is right", 44),
    ],
  },
  learners: {
    Peserta: [
      c("email", "Email yang sudah terdaftar. Akun baru tidak bisa dibuat dari sini", "A registered email. New accounts cannot be made here", { width: 32, must: true }), c("nama", "Hanya informasi", "For information only", { width: 26, info: true }),
      c("akses", "ya membuka akses penuh, tidak mencabutnya, kosong berarti tetap", "ya opens full access, tidak removes it, empty keeps it", { options: yes }), c("sampai", "Tanggal akhir akses, contoh 2027-06-30. Kosong berarti tanpa batas untuk akses baru, dan tetap untuk yang sudah punya", "Last day of access, for example 2027-06-30. Empty means no end for new access, and no change for people who have it", { width: 14 }), c("catatan", "Catatan pribadi. Kosong berarti tetap", "Private note. Empty keeps it", { width: 40 }),
      ...["akses_sekarang", "sampai_sekarang", "poin", "bergabung", "terakhir_aktif", "belanja", "kesibukan", "bidang", "tujuan", "pengalaman", "usia", "tahu_dari", "kota", "whatsapp"].map((k) => c(k, "Hanya informasi", "For information only", { info: true, width: 18 })),
    ],
  },
  orders: {
    Pesanan: [
      c("kode", "Kode pesanan", "Order code", { width: 16, must: true }), c("keputusan", "paid menerima dan membuka akses, rejected menolak, kosong berarti tetap menunggu", "paid accepts and opens access, rejected refuses, empty keeps waiting", { options: ["paid", "rejected"] }),
      c("cara_bayar", "Dipakai saat keputusan paid. Kosong berarti transfer", "Used with paid. Empty means transfer", { options: methods }),
      ...["invoice", "status", "email", "nama", "jumlah", "jenis_harga", "dibuat", "diputuskan"].map((k) => c(k, "Hanya informasi", "For information only", { info: true, width: 20 })),
    ],
  },
};

const both = (key: string, v: L): Row => ({ [`${key}_id`]: v.id, [`${key}_en`]: v.en });
const list = (key: string, v: L[]): Row => ({ [`${key}_id`]: v.map((x) => x.id).join("\n"), [`${key}_en`]: v.map((x) => x.en).join("\n") });
const text = (r: Row, key: string): L => ({ id: r[`${key}_id`] ?? "", en: r[`${key}_en`] ?? "" });
const texts = (r: Row, key: string): L[] => { const en = lines(r[`${key}_en`] ?? ""); return lines(r[`${key}_id`] ?? "").map((id, i) => ({ id, en: en[i] ?? "" })); };
const yn = (v?: boolean) => (v ? "ya" : "tidak");
/** Reading stops at the first cell that makes no sense and names it. */
export class BadCell extends Error { constructor(public where: string) { super(where); } }
const parsed = <T>(name: string, { map, bad }: { map: T; bad?: string }): T => { if (bad !== undefined) throw new BadCell(`${name} "${bad.slice(0, 40)}"`); return map; };
const oneOf = <T extends string>(name: string, v: string, options: readonly T[]): T => { const found = options.find((x) => x === v.trim().toLowerCase()); if (!found) throw new BadCell(`${name} "${v.slice(0, 40)}"`); return found; };

export const exerciseRow = (e: Exercise): Row => ({
  id: e.id, ...both("judul", e.title), topik: e.topic, tingkat: e.level, gratis: yn(e.free), ...both("cerita", e.story), ...both("tugas", e.task),
  tabel: writeMap(e.cells), format: writeMap(e.formats), kunci: writeMap(e.solution), data_uji: writeMap(e.vary), fungsi_wajib: e.requires.join(", "), ...list("petunjuk", e.hints),
});
export function readExercise(r: Row) {
  const [formats, vary] = [parsed("format", readFormats(r.format ?? "")), parsed("data_uji", readCells(r.data_uji ?? ""))];
  return {
    title: text(r, "judul"), story: text(r, "cerita"), task: text(r, "tugas"), topic: oneOf("topik", r.topik ?? "", topicIds), level: oneOf("tingkat", r.tingkat ?? "", ["easy", "medium", "hard", "case"] as const), free: readYes(r.gratis ?? "") || undefined,
    cells: parsed("tabel", readCells(r.tabel ?? "")), solution: parsed("kunci", readCells(r.kunci ?? "")), requires: (r.fungsi_wajib ?? "").split(/[,\s]+/).filter(Boolean).map((f) => f.toUpperCase()), hints: texts(r, "petunjuk"),
    ...(Object.keys(formats).length && { formats }), ...(Object.keys(vary).length && { vary }),
  };
}

function blockRow(b: Block): Row {
  if (b.k === "video") return { jenis: b.k, ...both("teks", b.title), pengaturan: b.youtubeId };
  if (b.k === "sheet") return { jenis: b.k, ...both("teks", b.caption), data: writeMap(b.cells), format: writeMap(b.formats), pengaturan: b.select ?? "" };
  if (b.k === "lab") return { jenis: b.k, ...both("teks", b.task), data: b.data, pengaturan: writeMap({ jenis: b.lab, ...b.goal }) };
  if (b.k === "keys") return { jenis: b.k, pengaturan: b.group };
  return { jenis: b.k, ...both("teks", b.text) };
}
function readBlock(r: Row): Block {
  const k = oneOf("jenis", r.jenis ?? "", blockKinds);
  const [t, set] = [text(r, "teks"), (r.pengaturan ?? "").trim()];
  if (k === "video") return { k, title: t, youtubeId: /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(set)?.[1] ?? set };
  if (k === "sheet") { const formats = parsed("format", readFormats(r.format ?? "")); return { k, caption: t, cells: parsed("data", readCells(r.data ?? "")), ...(Object.keys(formats).length && { formats }), ...(set && { select: set.toUpperCase() }) }; }
  if (k === "lab") { const { jenis = "", ...goal } = parsed("pengaturan", readMap(set)); return { k, task: t, lab: oneOf("pengaturan jenis", jenis, labKinds), data: r.data ?? "", goal }; }
  if (k === "keys") return { k, group: oneOf("pengaturan", set, shortcutGroups) };
  return { k, text: t };
}

export function courseRows(x: Course): Sheets {
  const kursus = x.slug;
  const crest = crestOf(x);
  const all = x.modules.flatMap((m) => m.lessons.map((l) => ({ m, l })));
  return {
    Kursus: [{ kursus, jenis: x.kind, ...both("judul", x.title), ...both("ringkasan", x.summary), warna: x.color, sampul: x.cover, ...list("dikuasai", x.outcomes), lencana_tingkat: crest.tier, lencana_lambang: crest.charm, ...both("lencana_nama", crest.name) }],
    Pelajaran: all.map(({ m, l }) => ({ kursus, ...both("bagian", m.title), bagian_gratis: yn(m.free), pelajaran: l.slug, ...both("judul", l.title), jenis: l.type, menit: String(l.minutes), soal: l.type === "practice" ? l.exercise : "" })),
    Isi: all.flatMap(({ l }) => (l.type === "read" ? l.blocks.map((b) => ({ kursus, pelajaran: l.slug, ...blockRow(b) })) : [])),
    Kuis: all.flatMap(({ l }) => (l.type === "quiz" ? l.questions.map((q) => ({ kursus, pelajaran: l.slug, ...both("tanya", q.q), ...list("pilihan", q.options), jawaban: String(q.answer + 1), ...both("alasan", q.why) })) : [])),
  };
}
/** Builds a course again. What the file leaves out stays as it was, so a sheet with titles only never empties lessons. */
export function readCourse(row: Row, sheets: Sheets, old?: Course) {
  const mine = (name: string) => (sheets[name] ?? []).filter((r) => r.kursus?.trim() === row.kursus.trim());
  const [rows, blocks, quiz] = [mine("Pelajaran"), mine("Isi"), mine("Kuis")];
  const before = new Map(old?.modules.flatMap((m) => m.lessons).map((l) => [l.slug, l]));
  const modules: Course["modules"] = [];
  for (const r of rows) {
    const title = text(r, "bagian");
    if (!modules.length || modules.at(-1)!.title.id !== title.id) modules.push({ title, free: readYes(r.bagian_gratis ?? "") || undefined, lessons: [] });
    const slug = (r.pelajaran ?? "").trim();
    const base = { slug, title: text(r, "judul"), minutes: Number(r.menit) || 0 };
    const type = oneOf("jenis", r.jenis ?? "", lessonTypes);
    const was = before.get(slug);
    const [own, asked] = [blocks.filter((b) => b.pelajaran?.trim() === slug), quiz.filter((q) => q.pelajaran?.trim() === slug)];
    const lesson: Lesson = type === "practice" ? { ...base, type, exercise: (r.soal ?? "").trim() }
      : type === "read" ? { ...base, type, blocks: own.length || was?.type !== "read" ? own.map(readBlock) : was.blocks }
        : { ...base, type, questions: asked.length || was?.type !== "quiz" ? asked.map((q) => ({ q: text(q, "tanya"), options: texts(q, "pilihan"), answer: (Number(q.jawaban) || 0) - 1, why: text(q, "alasan") })) : was.questions };
    modules.at(-1)!.lessons.push(lesson);
  }
  const strays = [...blocks, ...quiz].find((b) => !rows.some((r) => r.pelajaran?.trim() === b.pelajaran?.trim()));
  if (rows.length && strays) throw new BadCell(`pelajaran "${strays.pelajaran ?? ""}"`);
  const badge = row.lencana_tingkat && row.lencana_lambang ? { tier: oneOf("lencana_tingkat", row.lencana_tingkat, tiers), charm: oneOf("lencana_lambang", row.lencana_lambang, charms), name: text(row, "lencana_nama") } : old?.badge;
  return {
    title: text(row, "judul"), summary: text(row, "ringkasan"), color: row.warna ? oneOf("warna", row.warna, covers) : (old?.color ?? "green"), cover: row.sampul || old?.cover || "=SUM(A1:A9)", outcomes: texts(row, "dikuasai"),
    ...(badge && { badge }), modules: rows.length ? modules : (old?.modules ?? []),
  };
}
