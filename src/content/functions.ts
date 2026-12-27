import { table, type L, type TopicId } from "./types";
import type { Cells } from "@/lib/sheet/engine";

/** Syntax only, kept separate so the sheet editor can load it cheaply. */
export { syntax } from "./syntax";

export type FunctionDoc = { name: string; topic: TopicId; what: L; cells: Cells; result: string };

const sales = table("Kota|Produk|Nilai\nBogor|Kopi|120\nDepok|Teh|80\nBogor|Teh|95\nBekasi|Kopi|150");
const list = table("Kode|Nama|Harga\nA1|Apel|9000\nB2|Beras|74000\nC3|Cabai|38000");
const nums = table("Angka\n12\n7\n30\n21");
const words = { A1: "excel hack Academy" };
const d = (name: string, topic: TopicId, id: string, en: string, base: Cells, formula: string, at = "E2"): FunctionDoc => ({
  name, topic, what: { id, en }, cells: { ...base, [at]: formula }, result: at,
});

export const functionDocs: FunctionDoc[] = [
  d("SUM", "stats", "Menjumlahkan semua angka dalam rentang.", "Adds every number in a range.", sales, "=SUM(C2:C5)"),
  d("AVERAGE", "stats", "Menghitung rata-rata. Sel kosong dan teks dilewati.", "Calculates the average. Empty and text cells are skipped.", sales, "=AVERAGE(C2:C5)"),
  d("COUNT", "stats", "Menghitung berapa sel yang berisi angka.", "Counts the cells that hold numbers.", sales, "=COUNT(A1:C5)"),
  d("COUNTA", "stats", "Menghitung semua sel yang tidak kosong.", "Counts every cell that is not empty.", sales, "=COUNTA(A2:A8)"),
  d("COUNTBLANK", "stats", "Menghitung sel yang kosong.", "Counts empty cells.", sales, "=COUNTBLANK(A2:A8)"),
  d("MAX", "stats", "Mengambil angka terbesar.", "Returns the largest number.", sales, "=MAX(C2:C5)"),
  d("MIN", "stats", "Mengambil angka terkecil.", "Returns the smallest number.", sales, "=MIN(C2:C5)"),
  d("MEDIAN", "stats", "Mengambil nilai tengah setelah angka diurutkan.", "Returns the middle value after sorting.", nums, "=MEDIAN(A2:A5)", "C2"),
  d("LARGE", "stats", "Mengambil angka terbesar urutan ke sekian.", "Returns the nth largest number.", nums, "=LARGE(A2:A5,2)", "C2"),
  d("SMALL", "stats", "Mengambil angka terkecil urutan ke sekian.", "Returns the nth smallest number.", nums, "=SMALL(A2:A5,2)", "C2"),
  d("RANK", "stats", "Memberi peringkat sebuah angka di dalam daftar.", "Ranks a number within a list.", nums, "=RANK(A5,A2:A5)", "C2"),
  d("PRODUCT", "stats", "Mengalikan semua angka dalam rentang.", "Multiplies every number in a range.", nums, "=PRODUCT(A2:A3)", "C2"),
  d("SUMPRODUCT", "stats", "Mengalikan dua rentang baris demi baris, lalu menjumlahkan hasilnya.", "Multiplies two ranges row by row, then adds the results.", table("Jumlah|Harga\n2|500\n3|200\n1|900"), "=SUMPRODUCT(A2:A4,B2:B4)", "D2"),
  d("SUMIF", "conditional", "Menjumlahkan baris yang memenuhi satu syarat.", "Adds the rows that meet one condition.", sales, '=SUMIF(A2:A5,"Bogor",C2:C5)'),
  d("SUMIFS", "conditional", "Menjumlahkan baris yang memenuhi beberapa syarat sekaligus.", "Adds the rows that meet several conditions.", sales, '=SUMIFS(C2:C5,A2:A5,"Bogor",B2:B5,"Kopi")'),
  d("COUNTIF", "conditional", "Menghitung sel yang memenuhi satu syarat.", "Counts the cells that meet one condition.", sales, '=COUNTIF(C2:C5,">=95")'),
  d("COUNTIFS", "conditional", "Menghitung baris yang memenuhi beberapa syarat.", "Counts the rows that meet several conditions.", sales, '=COUNTIFS(A2:A5,"Bogor",C2:C5,">100")'),
  d("AVERAGEIF", "conditional", "Menghitung rata-rata baris yang memenuhi satu syarat.", "Averages the rows that meet one condition.", sales, '=AVERAGEIF(B2:B5,"Kopi",C2:C5)'),
  d("AVERAGEIFS", "conditional", "Menghitung rata-rata baris yang memenuhi beberapa syarat.", "Averages the rows that meet several conditions.", sales, '=AVERAGEIFS(C2:C5,A2:A5,"Bogor",B2:B5,"Teh")'),
  d("IF", "logic", "Memilih satu dari dua hasil berdasarkan syarat.", "Picks one of two results based on a condition.", sales, '=IF(C2>100,"Tinggi","Rendah")'),
  d("IFS", "logic", "Memeriksa beberapa syarat berurutan dan mengambil hasil pertama yang benar.", "Checks several conditions in order and returns the first match.", sales, '=IFS(C2>200,"Tinggi",C2>100,"Sedang",TRUE,"Rendah")'),
  d("AND", "logic", "Benar bila semua syarat benar.", "True when every condition is true.", sales, "=AND(C2>100,C3>100)"),
  d("OR", "logic", "Benar bila minimal satu syarat benar.", "True when at least one condition is true.", sales, "=OR(C2>100,C3>100)"),
  d("NOT", "logic", "Membalik benar menjadi salah dan sebaliknya.", "Turns true into false and the other way round.", sales, "=NOT(C2>100)"),
  d("IFERROR", "logic", "Menampilkan nilai pengganti saat rumus menghasilkan error.", "Shows a replacement when a formula returns an error.", sales, '=IFERROR(C2/0,"Tidak bisa dihitung")'),
  d("IFNA", "logic", "Menampilkan nilai pengganti khusus untuk pencarian yang gagal.", "Shows a replacement only when a lookup finds nothing.", list, '=IFNA(VLOOKUP("Z9",A2:C4,2,FALSE),"Tidak ada")'),
  d("VLOOKUP", "lookup", "Mencari di kolom paling kiri, lalu mengambil nilai di kolom sebelah kanannya.", "Searches the leftmost column, then returns a value from a column to its right.", list, '=VLOOKUP("B2",A2:C4,3,FALSE)'),
  d("HLOOKUP", "lookup", "Mencari di baris paling atas, lalu mengambil nilai di baris bawahnya.", "Searches the top row, then returns a value from a row below.", table("Jan|Feb|Mar\n10|20|30"), '=HLOOKUP("Feb",A1:C2,2,FALSE)'),
  d("XLOOKUP", "lookup", "Mencari di satu kolom dan mengambil hasil dari kolom lain, ke arah mana pun.", "Searches one column and returns from another, in any direction.", list, '=XLOOKUP("Cabai",B2:B4,A2:A4)'),
  d("INDEX", "lookup", "Mengambil isi sel pada baris dan kolom tertentu di sebuah rentang.", "Returns the cell at a given row and column of a range.", list, "=INDEX(A2:C4,2,3)"),
  d("MATCH", "lookup", "Memberi tahu posisi sebuah nilai di dalam daftar.", "Tells you the position of a value in a list.", list, '=MATCH("Cabai",B2:B4,0)'),
  d("LEFT", "text", "Mengambil karakter dari sisi kiri teks.", "Takes characters from the left of a text.", words, "=LEFT(A1,5)", "A3"),
  d("RIGHT", "text", "Mengambil karakter dari sisi kanan teks.", "Takes characters from the right of a text.", words, "=RIGHT(A1,7)", "A3"),
  d("MID", "text", "Mengambil karakter dari tengah teks.", "Takes characters from the middle of a text.", words, "=MID(A1,7,4)", "A3"),
  d("LEN", "text", "Menghitung jumlah karakter, termasuk spasi.", "Counts characters, including spaces.", words, "=LEN(A1)", "A3"),
  d("UPPER", "text", "Mengubah semua huruf menjadi besar.", "Turns every letter into a capital.", words, "=UPPER(A1)", "A3"),
  d("LOWER", "text", "Mengubah semua huruf menjadi kecil.", "Turns every letter into lower case.", words, "=LOWER(A1)", "A3"),
  d("PROPER", "text", "Membesarkan huruf pertama setiap kata.", "Capitalises the first letter of each word.", words, "=PROPER(A1)", "A3"),
  d("TRIM", "text", "Membuang spasi berlebih di awal, akhir, dan di antara kata.", "Removes extra spaces at the start, end, and between words.", { A1: "  jakarta   selatan " }, "=TRIM(A1)", "A3"),
  d("CONCAT", "text", "Menggabungkan beberapa teks menjadi satu.", "Joins several texts into one.", list, '=CONCAT(A2,"-",B2)'),
  d("CONCATENATE", "text", "Versi lama dari CONCAT yang masih sering ditemui.", "The older version of CONCAT, still common in existing files.", list, '=CONCATENATE(B2," ",C2)'),
  d("TEXTJOIN", "text", "Menggabungkan banyak sel dengan pemisah yang sama.", "Joins many cells with the same separator.", list, '=TEXTJOIN(", ",TRUE,B2:B4)'),
  d("SUBSTITUTE", "text", "Mengganti bagian teks dengan teks lain.", "Replaces part of a text with another.", { A1: "0812-3344-5566" }, '=SUBSTITUTE(A1,"-","")', "A3"),
  d("FIND", "text", "Mencari posisi teks. Huruf besar dan kecil dibedakan.", "Finds the position of a text. Case matters.", words, '=FIND("A",A1)', "A3"),
  d("SEARCH", "text", "Mencari posisi teks tanpa membedakan huruf besar dan kecil.", "Finds the position of a text, ignoring case.", words, '=SEARCH("A",A1)', "A3"),
  d("VALUE", "text", "Mengubah teks yang berisi angka menjadi angka.", "Turns text that holds a number into a number.", { A1: "INV-250" }, "=VALUE(RIGHT(A1,3))*2", "A3"),
  d("ROUND", "numdate", "Membulatkan ke jumlah desimal tertentu.", "Rounds to a number of decimals.", { A1: "1234.567" }, "=ROUND(A1,1)", "A3"),
  d("ROUNDUP", "numdate", "Selalu membulatkan menjauhi nol.", "Always rounds away from zero.", { A1: "1234.123" }, "=ROUNDUP(A1,0)", "A3"),
  d("ROUNDDOWN", "numdate", "Selalu membulatkan mendekati nol.", "Always rounds towards zero.", { A1: "1234.987" }, "=ROUNDDOWN(A1,0)", "A3"),
  d("INT", "numdate", "Mengambil bilangan bulat di bawahnya.", "Rounds down to the nearest whole number.", { A1: "8.9" }, "=INT(A1)", "A3"),
  d("ABS", "numdate", "Menghilangkan tanda minus.", "Removes the minus sign.", { A1: "-45" }, "=ABS(A1)", "A3"),
  d("MOD", "numdate", "Mengambil sisa pembagian.", "Returns the remainder of a division.", { A1: "17" }, "=MOD(A1,5)", "A3"),
  d("DATE", "numdate", "Membuat tanggal dari tahun, bulan, dan hari.", "Builds a date from year, month, and day.", { A1: "2026", B1: "8", C1: "17" }, "=DATE(A1,B1,C1)", "A3"),
  d("YEAR", "numdate", "Mengambil tahun dari sebuah tanggal.", "Returns the year of a date.", { A1: "2026-08-17" }, "=YEAR(A1)", "A3"),
  d("MONTH", "numdate", "Mengambil nomor bulan dari sebuah tanggal.", "Returns the month number of a date.", { A1: "2026-08-17" }, "=MONTH(A1)", "A3"),
  d("DAY", "numdate", "Mengambil tanggal dalam bulan.", "Returns the day of the month.", { A1: "2026-08-17" }, "=DAY(A1)", "A3"),
  d("MAXIFS", "conditional", "Mengambil angka terbesar dari baris yang memenuhi syarat.", "Returns the largest number among matching rows.", sales, '=MAXIFS(C2:C5,B2:B5,"Kopi")'),
  d("MINIFS", "conditional", "Mengambil angka terkecil dari baris yang memenuhi syarat.", "Returns the smallest number among matching rows.", sales, '=MINIFS(C2:C5,A2:A5,"Bogor")'),
  d("SUBTOTAL", "stats", "Menghitung baris yang tampil saja saat data difilter. Kode 9 menjumlah, 1 merata-rata.", "Works on visible rows only when data is filtered. Code 9 adds, 1 averages.", sales, "=SUBTOTAL(9,C2:C5)"),
  d("CHOOSE", "logic", "Mengambil pilihan menurut nomor urutnya.", "Picks an item by its position.", { A2: "2" }, '=CHOOSE(A2,"Kecil","Sedang","Besar")', "C2"),
  d("SWITCH", "logic", "Mencocokkan satu nilai dengan beberapa pasangan jawaban.", "Matches one value against several pairs of answers.", { A2: "B" }, '=SWITCH(A2,"A","Lunas","B","Cicil","Cek")', "C2"),
  d("WEEKDAY", "numdate", "Mengambil nomor hari. Kode 2 berarti Senin adalah 1.", "Returns the number of the weekday. Code 2 makes Monday 1.", { A2: "2026-06-01" }, "=WEEKDAY(A2,2)", "C2"),
  d("EDATE", "numdate", "Maju atau mundur beberapa bulan di tanggal yang sama.", "Moves a date by some months, on the same day.", { A2: "2026-01-31" }, "=DAY(EDATE(A2,1))", "C2"),
  d("EOMONTH", "numdate", "Mengambil tanggal terakhir di bulan itu atau bulan lain.", "Returns the last day of this or another month.", { A2: "2026-02-10" }, "=DAY(EOMONTH(A2,0))", "C2"),
  d("DATEDIF", "numdate", "Menghitung selisih dua tanggal dalam tahun, bulan, atau hari.", "Counts the years, months, or days between two dates.", { A2: "2021-03-15", B2: "2026-01-10" }, '=DATEDIF(A2,B2,"Y")', "D2"),
  d("PMT", "numdate", "Menghitung cicilan tetap dari pinjaman. Hasilnya negatif karena uang keluar.", "Works out the fixed payment of a loan. It is negative because money leaves.", table("Pinjaman|12000000\nBunga setahun|12%\nBulan|12"), "=PMT(B2/12,B3,B1)", "D2"),
];
export const functionByName = new Map(functionDocs.map((f) => [f.name, f]));
