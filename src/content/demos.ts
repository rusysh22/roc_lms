import type { Cells, Formats } from "@/lib/sheet/engine";
import { span, table, type L } from "./types";

/** Short questions that take turns on the landing page and the sign-in screen. */
export type Demo = { title: L; task: L; cells: Cells; formats?: Formats; target: string; options: string[]; answer: number; requires: string[]; vary?: Cells };
export const demos: Demo[] = [
  {
    title: { id: "Total penjualan", en: "Total sales" }, task: { id: "Jumlahkan penjualan empat bulan di `B6`.", en: "Add up four months of sales in `B6`." },
    cells: table("Bulan|Penjualan\nJanuari|15000000\nFebruari|18000000\nMaret|12500000\nApril|20500000\nTotal"), formats: span("B", 2, 6, "idr"),
    target: "B6", options: ["=SUM(B2:B4)", "66000000", "=B2+B3+B4+B5", "=SUM(B2:B5)"], answer: 3, requires: ["SUM"],
  },
  {
    title: { id: "Lulus atau remedial", en: "Pass or retake" }, task: { id: "Nilai minimal 75. Tentukan status Bagas di `C3`.", en: "The pass mark is 75. Work out the status for Bagas in `C3`." },
    cells: { ...table("Murid|Nilai|Status\nAlya|82\nBagas|68\nCitra|91"), C2: "Lulus", C4: "Lulus" },
    target: "C3", options: ['=IF(B3>=75,Lulus,Remedial)', '=IF(B3>=75,"Lulus","Remedial")', '=IF(B3<75,"Lulus","Remedial")', "Remedial"], answer: 1, requires: ["IF"], vary: { B3: "90" },
  },
  {
    title: { id: "Cari harga dari kode", en: "Find a price by code" }, task: { id: "Ambil harga untuk kode di `A6`, tulis di `B6`.", en: "Get the price for the code in `A6` and put it in `B6`." },
    cells: { ...table("Kode|Barang|Harga\nK01|Kopi|18000\nK02|Teh|12000\nK03|Susu|15000"), A6: "K02" }, formats: { ...span("C", 2, 4, "idr"), B6: "idr" },
    target: "B6", options: ["=VLOOKUP(A6,A2:C4,3,FALSE)", "=VLOOKUP(A6,A2:C4,2,FALSE)", "12000", "=VLOOKUP(A6,B2:C4,2,FALSE)"], answer: 0, requires: ["VLOOKUP"], vary: { A6: "K03" },
  },
  {
    title: { id: "Omzet satu kota", en: "Sales for one city" }, task: { id: "Jumlahkan omzet kota Medan saja di `B6`.", en: "Add up sales for Medan only in `B6`." },
    cells: table("Kota|Omzet\nMedan|4000000\nSolo|2500000\nMedan|3500000\nPadang|1800000\nTotal Medan"), formats: span("B", 2, 6, "idr"),
    target: "B6", options: ["=SUM(B2:B5)", "=B2+B4", '=SUMIF(A2:A5,"Medan",B2:B5)', '=COUNTIF(A2:A5,"Medan")'], answer: 2, requires: ["SUMIF"], vary: { A3: "Medan", B2: "4100000" },
  },
  {
    title: { id: "Nama yang berantakan", en: "Messy names" }, task: { id: "Rapikan spasi dan huruf besar nama di `A2`, tulis di `B2`.", en: "Fix the spaces and capitals of the name in `A2`, in `B2`." },
    cells: { A1: "Nama asli", B1: "Nama rapi", A2: "  rina   putri", A3: "BAGAS adi  ", B3: "Bagas Adi" },
    target: "B2", options: ["=TRIM(A2)", "Rina Putri", "=UPPER(A2)", "=PROPER(TRIM(A2))"], answer: 3, requires: ["TRIM", "PROPER"], vary: { A2: " dewi   ayu " },
  },
];
