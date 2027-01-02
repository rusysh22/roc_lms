import "server-only";
import ExcelJS from "exceljs";
import { choices, prompts, steps } from "@/content/data-guide";
import type { L, Locale } from "@/content/types";
import { books, type Column, type DataKind, type Row, type Sheets } from "@/lib/workbook";

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_ROWS = 3000;
const GUIDE = "Panduan";
const OPTIONS = "Pilihan";
const word = {
  sheet: { id: "Sheet", en: "Sheet" }, column: { id: "Kolom", en: "Column" }, must: { id: "Wajib", en: "Required" }, note: { id: "Arti", en: "Meaning" }, options: { id: "Pilihan", en: "Options" }, value: { id: "Nilai", en: "Value" }, used: { id: "Dipakai di", en: "Used in" },
  yes: { id: "Ya", en: "Yes" }, how: { id: "Cara mengisi", en: "How to fill this in" }, ai: { id: "Minta bantuan AI", en: "Ask an AI for help" }, aiHint: { id: "Unggah berkas ini ke AI, lalu tempel teks berikut.", en: "Upload this file to an AI, then paste this text." }, columns: { id: "Arti setiap kolom", en: "What each column means" }, info: { id: "Informasi saja", en: "Information only" },
} satisfies Record<string, L>;
const paint = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const [NIGHT, GOLD, GREY, PALE] = ["FF141B33", "FFF2C14E", "FF6B7280", "FFF3F4F6"];

function head(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.height = 24;
  row.alignment = { vertical: "middle" };
  row.eachCell((cell) => { cell.fill = paint(NIGHT); });
}
function dataSheet(book: ExcelJS.Workbook, name: string, columns: Column[], rows: Row[], l: Locale) {
  const ws = book.addWorksheet(name, { views: [{ state: "frozen", xSplit: 1, ySplit: 1 }], properties: { tabColor: { argb: GOLD } } });
  ws.columns = columns.map((c) => ({ width: c.width ?? 16 }));
  const top = ws.addRow(columns.map((c) => (c.must ? `${c.key} *` : c.key)));
  head(top);
  columns.forEach((c, i) => {
    const cell = top.getCell(i + 1);
    cell.note = [c.note[l], c.options && c.options.join(", ")].filter(Boolean).join("\n");
    if (c.must) cell.font = { bold: true, color: { argb: GOLD } };
    if (c.info) cell.fill = paint(GREY);
  });
  for (const r of rows) {
    // Text stays text, also when it starts with "=". Nothing from learners can become a formula.
    const row = ws.addRow(columns.map((c) => r[c.key] || null));
    row.height = columns.some((c) => (r[c.key] ?? "").length > (c.width ?? 16) || (r[c.key] ?? "").includes("\n")) ? 75 : 20;
    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.alignment = { vertical: "top", wrapText: true };
      if (c.info) { cell.fill = paint(PALE); cell.font = { color: { argb: GREY } }; }
    });
  }
  const last = rows.length + 500;
  // Missing from the type file of exceljs, but the documented way to cover a whole column.
  const rules = (ws as unknown as { dataValidations: { add(range: string, rule: ExcelJS.DataValidation): void } }).dataValidations;
  columns.forEach((c, i) => {
    if (!c.options || c.info) return;
    const at = ws.getColumn(i + 1).letter;
    rules.add(`${at}2:${at}${last}`, { type: "list", allowBlank: true, formulae: [`"${c.options.join(",")}"`], showErrorMessage: true, errorTitle: c.key, error: c.options.join(", ").slice(0, 250) });
  });
}

/** One plain table. Every value stays text, so a name can never become a formula. */
export async function writeList(name: string, columns: string[], rows: string[][]) {
  const book = new ExcelJS.Workbook();
  book.creator = "ExcelHack Academy";
  const ws = book.addWorksheet(name, { views: [{ state: "frozen", xSplit: 1, ySplit: 1 }], properties: { tabColor: { argb: GOLD } } });
  ws.columns = columns.map((c, i) => ({ width: Math.min(40, Math.max(c.length, ...rows.slice(0, 200).map((r) => r[i].length)) + 4) }));
  head(ws.addRow(columns));
  for (const r of rows) ws.addRow(r);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return Buffer.from(await book.xlsx.writeBuffer());
}

/** A workbook that explains itself: the guide first, then the data, then every allowed value. */
export async function writeBook(kind: DataKind, sheets: Sheets, l: Locale, exercises: { id: string; title: string }[] = []) {
  const book = new ExcelJS.Workbook();
  book.creator = "ExcelHack Academy";
  const guide = book.addWorksheet(GUIDE, { properties: { tabColor: { argb: NIGHT } } });
  guide.columns = [{ width: 16 }, { width: 22 }, { width: 14 }, { width: 80 }, { width: 50 }];
  const title = (text: string) => { const r = guide.addRow([text]); r.font = { bold: true, size: 14 }; r.height = 28; r.alignment = { vertical: "middle" }; };
  const wide = (text: string, height: number) => { const r = guide.addRow([text]); guide.mergeCells(r.number, 1, r.number, 5); r.getCell(1).alignment = { wrapText: true, vertical: "top" }; r.height = height; return r; };
  title(word.how[l]);
  steps[kind].forEach((s, i) => wide(`${i + 1}. ${s[l]}`, 20));
  const prompt = prompts[kind];
  if (prompt) {
    guide.addRow([]);
    title(word.ai[l]);
    wide(word.aiHint[l], 20);
    wide(prompt[l], 110).getCell(1).fill = paint(PALE);
  }
  guide.addRow([]);
  title(word.columns[l]);
  head(guide.addRow([word.sheet[l], word.column[l], word.must[l], word.note[l], word.options[l]]));
  for (const [name, columns] of Object.entries(books[kind])) for (const c of columns) {
    guide.addRow([name, c.key, c.info ? word.info[l] : c.must ? word.yes[l] : "", c.note[l], c.options?.join(", ") ?? ""]).alignment = { wrapText: true, vertical: "top" };
  }
  for (const [name, columns] of Object.entries(books[kind])) dataSheet(book, name, columns, sheets[name] ?? [], l);
  const options = book.addWorksheet(OPTIONS, { views: [{ state: "frozen", ySplit: 1 }], properties: { tabColor: { argb: NIGHT } } });
  options.columns = [{ width: 26 }, { width: 48 }, { width: 80 }];
  head(options.addRow([word.used[l], word.value[l], word.note[l]]));
  for (const row of choices(kind, l, exercises)) options.addRow(row);
  options.autoFilter = "A1:C1";
  return Buffer.from(await book.xlsx.writeBuffer());
}

/** What someone sees in a cell, as text. A formula typed as a real formula keeps its "=". */
function plain(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v === null || v === undefined) return "";
  if (cell.formula) return `=${cell.formula}`;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((x) => x.text).join("");
    if ("text" in v) return typeof v.text === "string" ? v.text : ((v.text as ExcelJS.CellRichTextValue).richText ?? []).map((x) => x.text).join("");
    return "";
  }
  return typeof v === "boolean" ? String(v).toUpperCase() : String(v);
}

export type Refused = { ok: false; code: "file" | "sheet" | "column" | "rows" | "nothing"; where?: string };
/** Reads the data sheets by column name, so columns may be moved. `#` keeps the row number for messages. */
export async function readBook(kind: DataKind, bytes: ArrayBuffer): Promise<{ ok: true; sheets: Sheets } | Refused> {
  const book = new ExcelJS.Workbook();
  try { await book.xlsx.load(bytes); } catch { return { ok: false, code: "file" }; }
  const sheets: Sheets = {};
  let total = 0;
  const names = Object.keys(books[kind]);
  for (const [i, name] of names.entries()) {
    const ws = book.worksheets.find((w) => w.name.trim().toLowerCase() === name.toLowerCase());
    sheets[name] = [];
    if (!ws) { if (i) continue; return { ok: false, code: "sheet", where: name }; }
    const keys = new Map<number, string>();
    ws.getRow(1).eachCell((cell, at) => { keys.set(at, plain(cell).replace(/\s*\*\s*$/, "").trim().toLowerCase()); });
    const found = new Set(keys.values());
    const missing = books[kind][name].find((c) => c.must && !found.has(c.key));
    if (missing) return { ok: false, code: "column", where: `${name}, ${missing.key}` };
    ws.eachRow((row, n) => {
      if (n === 1 || total > MAX_ROWS) return;
      const out: Row = {};
      for (const [at, key] of keys) out[key] = plain(row.getCell(at));
      if (Object.values(out).every((v) => !v.trim())) return;
      total++;
      sheets[name].push({ ...out, "#": String(n) });
    });
    if (total > MAX_ROWS) return { ok: false, code: "rows", where: String(MAX_ROWS) };
  }
  return total ? { ok: true, sheets } : { ok: false, code: "nothing" };
}
