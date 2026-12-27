import type { L } from "./types";

/**
 * Shortcuts for Excel on Windows, sorted by purpose.
 * "+" means together, "," means one after another. `solo` ones belong to the browser, so they are listed but not trained.
 */
export type Shortcut = { keys: string; what: L; solo?: true };
export const shortcutGroups = ["formula", "move", "select", "edit", "format", "data", "ribbon", "file"] as const;
export type ShortcutGroup = (typeof shortcutGroups)[number];
const s = (keys: string, id: string, en: string, solo?: true): Shortcut => ({ keys, what: { id, en }, ...(solo && { solo }) });

export const groupNames: Record<ShortcutGroup, { title: L; about: L }> = {
  formula: { title: { id: "Rumus", en: "Formulas" }, about: { id: "Menulis dan memeriksa rumus", en: "Write and check formulas" } },
  move: { title: { id: "Pindah cepat", en: "Move fast" }, about: { id: "Melompat di lembar yang besar", en: "Jump around large sheets" } },
  select: { title: { id: "Memilih", en: "Select" }, about: { id: "Blok data tanpa mouse", en: "Mark data without a mouse" } },
  edit: { title: { id: "Mengisi dan mengubah", en: "Fill and edit" }, about: { id: "Salin, tempel, dan isi", en: "Copy, paste, and fill" } },
  format: { title: { id: "Format", en: "Format" }, about: { id: "Rapikan angka dan sel", en: "Tidy numbers and cells" } },
  data: { title: { id: "Data, Pivot, grafik", en: "Data, Pivot, charts" }, about: { id: "Tabel, filter, dan grafik", en: "Tables, filters, and charts" } },
  ribbon: { title: { id: "Jurus Alt", en: "Alt moves" }, about: { id: "Tekan satu per satu, bukan bersamaan", en: "Press one by one, not together" } },
  file: { title: { id: "Berkas dan jendela", en: "Files and windows" }, about: { id: "Simpan, cetak, dan sheet baru", en: "Save, print, and new sheets" } },
};
export const shortcuts: Record<ShortcutGroup, Shortcut[]> = {
  formula: [
    s("Alt + =", "Menjumlah otomatis", "Insert an automatic sum"),
    s("F4", "Mengunci alamat sel dengan tanda dolar", "Lock a cell address with dollar signs"),
    s("F2", "Mengubah isi sel", "Edit the cell"),
    s("Ctrl + `", "Menampilkan semua rumus", "Show every formula"),
    s("Shift + F3", "Membuka penyisip fungsi", "Open the function wizard"),
    s("F9", "Menghitung ulang semua rumus", "Recalculate every formula"),
    s("Ctrl + F3", "Membuka daftar nama rentang", "Open the name manager"),
    s("Ctrl + Shift + Enter", "Memasukkan rumus array gaya lama", "Enter a classic array formula"),
  ],
  move: [
    s("Ctrl + ↓", "Ke ujung bawah data", "To the bottom edge of the data"),
    s("Ctrl + →", "Ke ujung kanan data", "To the right edge of the data"),
    s("Ctrl + Home", "Ke sel A1", "To cell A1"),
    s("Ctrl + End", "Ke sel terakhir yang terpakai", "To the last used cell"),
    s("Ctrl + G", "Menuju alamat tertentu", "Go to an address"),
    s("Ctrl + F", "Mencari teks atau angka", "Find text or numbers"),
    s("Ctrl + PageDown", "Ke sheet berikutnya", "To the next sheet", true),
    s("Ctrl + PageUp", "Ke sheet sebelumnya", "To the previous sheet", true),
  ],
  select: [
    s("Ctrl + A", "Memilih seluruh data", "Select all the data"),
    s("Ctrl + Shift + ↓", "Memilih sampai ujung bawah", "Select to the bottom edge"),
    s("Ctrl + Shift + →", "Memilih sampai ujung kanan", "Select to the right edge"),
    s("Ctrl + Space", "Memilih satu kolom penuh", "Select the whole column"),
    s("Shift + Space", "Memilih satu baris penuh", "Select the whole row"),
    s("Alt + ;", "Memilih sel yang terlihat saja", "Select visible cells only"),
    s("Shift + ↓", "Menambah pilihan satu baris", "Extend the selection by one row"),
  ],
  edit: [
    s("Ctrl + D", "Mengisi ke bawah", "Fill down"),
    s("Ctrl + R", "Mengisi ke kanan", "Fill right"),
    s("Ctrl + Enter", "Mengisi semua sel terpilih sekaligus", "Fill every selected cell at once"),
    s("Ctrl + E", "Flash Fill, meniru pola isianmu", "Flash Fill, follow your pattern"),
    s("Alt + Enter", "Baris baru di dalam sel", "New line inside the cell"),
    s("Ctrl + Alt + V", "Membuka tempel khusus", "Open paste special"),
    s("Ctrl + ;", "Menulis tanggal hari ini", "Type today's date"),
    s("Ctrl + -", "Menghapus baris, kolom, atau sel", "Delete rows, columns, or cells"),
    s("Ctrl + Shift + =", "Menyisipkan baris, kolom, atau sel", "Insert rows, columns, or cells"),
    s("Ctrl + H", "Mencari dan mengganti", "Find and replace"),
    s("Ctrl + Z", "Mengurungkan", "Undo"),
    s("Ctrl + Y", "Mengulangi", "Redo"),
  ],
  format: [
    s("Ctrl + 1", "Membuka format sel", "Open format cells"),
    s("Ctrl + B", "Menebalkan", "Bold"),
    s("Ctrl + I", "Memiringkan", "Italic"),
    s("Ctrl + Shift + 4", "Format mata uang", "Currency format"),
    s("Ctrl + Shift + 5", "Format persen", "Percent format"),
    s("Ctrl + Shift + 3", "Format tanggal", "Date format"),
    s("Ctrl + Shift + 1", "Format angka dengan pemisah ribuan", "Number format with separators"),
    s("Ctrl + Shift + 7", "Memberi garis tepi luar", "Add an outside border"),
    s("Ctrl + 9", "Menyembunyikan baris", "Hide rows"),
    s("Ctrl + 0", "Menyembunyikan kolom", "Hide columns"),
  ],
  data: [
    s("Ctrl + T", "Mengubah data menjadi tabel", "Turn the data into a table", true),
    s("Ctrl + Shift + L", "Memasang atau melepas filter", "Turn filters on or off"),
    s("Alt + ↓", "Membuka daftar filter di judul kolom", "Open the filter list of a header"),
    s("Alt + F1", "Membuat grafik di sheet ini", "Create a chart on this sheet"),
    s("F11", "Membuat grafik di sheet baru", "Create a chart on a new sheet"),
    s("Alt + F5", "Menyegarkan Pivot Table", "Refresh the Pivot Table"),
    s("Ctrl + Alt + F5", "Menyegarkan semua data", "Refresh all data"),
    s("Alt + Shift + →", "Mengelompokkan baris atau isi Pivot", "Group rows or Pivot items"),
    s("Alt + Shift + ←", "Melepas kelompok", "Ungroup"),
  ],
  ribbon: [
    s("Alt, H, O, I", "Lebar kolom otomatis", "Autofit the column width"),
    s("Alt, H, B, A", "Garis tepi di semua sel", "Borders on every cell"),
    s("Alt, H, W", "Teks turun baris di dalam sel", "Wrap text"),
    s("Alt, H, M, C", "Gabungkan sel dan ke tengah", "Merge and centre"),
    s("Alt, H, V, V", "Tempel nilainya saja", "Paste values only"),
    s("Alt, H, L", "Membuka conditional formatting", "Open conditional formatting"),
    s("Alt, N, V", "Menyisipkan Pivot Table", "Insert a Pivot Table"),
    s("Alt, A, M", "Menghapus duplikat", "Remove duplicates"),
    s("Alt, A, V, V", "Membuka validasi data", "Open data validation"),
    s("Alt, A, T", "Memasang filter", "Turn on the filter"),
    s("Alt, W, F, F", "Membekukan panel", "Freeze panes"),
  ],
  file: [
    s("Ctrl + S", "Menyimpan", "Save"),
    s("F12", "Menyimpan dengan nama lain", "Save as"),
    s("Ctrl + P", "Mencetak", "Print"),
    s("Shift + F11", "Menambah sheet baru", "Add a new sheet"),
    s("Ctrl + F1", "Menyembunyikan atau menampilkan ribbon", "Hide or show the ribbon"),
    s("Alt + F11", "Membuka editor VBA", "Open the VBA editor"),
    s("F7", "Memeriksa ejaan", "Check the spelling"),
    s("Ctrl + N", "Berkas baru", "New workbook", true),
    s("Ctrl + W", "Menutup berkas", "Close the workbook", true),
  ],
};
export const isGroup = (v: string): v is ShortcutGroup => (shortcutGroups as readonly string[]).includes(v);
/** Several keys together make one step, a ribbon path has many steps. */
export const stepsOf = (keys: string) => keys.split(", ").map((step) => step.split(" + "));

const codes: Record<string, string> = { "=": "Equal", "-": "Minus", ";": "Semicolon", "`": "Backquote", "↓": "ArrowDown", "↑": "ArrowUp", "→": "ArrowRight", "←": "ArrowLeft", Space: "Space", Enter: "Enter", Home: "Home", End: "End", PageDown: "PageDown", PageUp: "PageUp" };
const codeOf = (key: string) => codes[key] ?? (/^[A-Z]$/.test(key) ? `Key${key}` : /^\d$/.test(key) ? `Digit${key}` : key);
type Press = { code: string; key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean };
export const isModifier = (key: string) => ["Control", "Shift", "Alt", "Meta", "AltGraph"].includes(key);
/** Does this key press complete the step? Letters also match by name, for other keyboard layouts. */
export function hits(step: string[], e: Press) {
  const main = step.at(-1)!;
  if (main === "Alt") return e.key === "Alt";
  const has = (k: string) => step.length > 1 && step.includes(k);
  if ((e.ctrlKey || e.metaKey) !== has("Ctrl") || e.shiftKey !== has("Shift") || e.altKey !== has("Alt")) return false;
  return e.code === codeOf(main) || (/^[A-Z]$/.test(main) && e.key.toUpperCase() === main) || (e.code === `Numpad${{ Enter: "Enter", "-": "Subtract" }[main] ?? "?"}`);
}
