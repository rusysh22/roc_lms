import { ask, drill, p, quiz, read, sheet, tip, tr, type T } from "./make";
import { span, table, type Course, type Cover, type Lesson } from "./types";

/** Sample courses for specific jobs. Three stages each. */
const course = (slug: string, color: Cover, cover: string, title: T, summary: T, outcomes: T[], stages: [T, Lesson[]][]): Course => ({
  slug, kind: "course", color, cover, title: tr(title), summary: tr(summary), outcomes: outcomes.map(tr),
  modules: stages.map(([name, lessons], i) => ({ title: tr(name), ...(i ? {} : { free: true }), lessons })),
});

export const moreCourses: Course[] = [
  course("rekap-dan-laporan", "teal", "=SUMIF(A:A,1,D:D)", ["Rekap dan Laporan", "Summaries and Reports"],
    ["Ubah ribuan baris menjadi satu tabel yang siap dirapatkan.", "Turn thousands of rows into one table for the meeting."],
    [["Merekap dengan banyak syarat", "Summarise with many conditions"], ["Menampilkan data teratas", "Show the top results"], ["Membandingkan target dan realisasi", "Compare target and actual"]],
    [
      [["Merekap dengan syarat", "Conditional summaries"], [
        read("banyak-syarat", 4, ["Akhiran S untuk banyak syarat", "The S means several conditions"], [
          p("`COUNTIFS`, `SUMIFS`, dan `AVERAGEIFS` menerima syarat sebanyak yang kamu butuhkan.", "`COUNTIFS`, `SUMIFS`, and `AVERAGEIFS` take as many conditions as you need."),
          sheet(table('Kota|Produk|Nilai||Pertanyaan|Hasil\nSolo|Teh|40||Solo dan Teh|=SUMIFS(C2:C5,A2:A5,"Solo",B2:B5,"Teh")\nSolo|Kopi|70||Berapa baris|=COUNTIFS(A2:A5,"Solo",B2:B5,"Teh")\nKudus|Teh|55\nSolo|Teh|35'), "F2", ["Ganti `Kopi` di `B3` menjadi `Teh`. Kedua hasil ikut berubah.", "Change `Kopi` in `B3` to `Teh`. Both results follow."]),
          tip("Di `SUMIFS`, kolom yang dijumlahkan ditulis paling depan.", "In `SUMIFS`, the column to add comes first."),
        ]),
        drill("faktur-lunas", 6, ["Faktur lunas per kota", "Paid invoices per city"], "countifs-lunas"),
        drill("rating-kurir", 6, ["Rating kurir yang adil", "A fair courier rating"], "averageifs-rating"),
      ]],
      [["Yang teratas", "The top results"], [
        read("urutan-ke-n", 3, ["Terbesar ke berapa", "The nth largest"], [
          p("`MAX` hanya memberi satu angka. `LARGE` bisa memberi urutan kedua, ketiga, dan seterusnya.", "`MAX` gives one number. `LARGE` gives the second, the third, and so on."),
          sheet(table("Skor||Urutan|Skor\n71||1|=LARGE(A2:A6,C2)\n94||2|=LARGE(A2:A6,C3)\n65\n88\n79"), "D2", ["Ubah angka di kolom `C` menjadi 3 atau 4.", "Change the numbers in column `C` to 3 or 4."]),
        ]),
        drill("tiga-besar", 5, ["Tiga penjualan terbesar", "Top three sales"], "large-tiga-besar"),
        quiz("kuis-rekap", ["Kuis: pilih fungsinya", "Quiz: pick the function"], [
          ask(["Menghitung baris dengan dua syarat memakai apa?", "Which one counts rows with two conditions?"], [["COUNTIF", "COUNTIF"], ["COUNTIFS", "COUNTIFS"], ["COUNTA", "COUNTA"]], 1, ["Akhiran S menerima lebih dari satu syarat.", "The S version takes several conditions."]),
          ask(["Apa hasil `=LARGE(A1:A3,2)` untuk 10, 30, 20?", "What is `=LARGE(A1:A3,2)` for 10, 30, 20?"], [["30", "30"], ["20", "20"], ["10", "10"]], 1, ["Urutannya 30, 20, 10. Yang kedua adalah 20.", "Sorted it is 30, 20, 10. The second is 20."]),
        ]),
      ]],
      [["Laporan ke atasan", "Reporting upward"], [
        read("persen-capaian", 4, ["Capaian dalam persen", "Achievement as a percentage"], [
          p("Capaian adalah realisasi dibagi target. Di Excel, 100% sama dengan angka 1.", "Achievement is actual divided by target. In Excel, 100% equals the number 1."),
          sheet(table("Tim|Target|Realisasi|Capaian\nA|200|230|=C2/B2\nB|150|120|=C3/B3"), "D2", ["Naikkan realisasi tim B sampai capaiannya 100%.", "Raise team B until it reaches 100%."], span("D", 2, 3, "pct")),
        ]),
        drill("target-cabang", 7, ["Capaian target cabang", "Branch target check"], "target-cabang"),
        drill("nilai-stok", 7, ["Nilai stok satu rumus", "Stock value in one formula"], "sumproduct-nilai-stok"),
      ]],
    ]),

  course("keuangan-usaha", "forest", "=(C2-B2)/C2", ["Keuangan Usaha Kecil", "Small Business Finance"],
    ["Tahu untung atau rugi sebelum akhir bulan.", "Know your profit before the month ends."],
    [["Menghitung modal dan margin", "Work out cost and margin"], ["Membuat buku kas", "Build a cash book"], ["Menentukan titik impas", "Find the break even point"]],
    [
      [["Modal dan margin", "Cost and margin"], [
        read("modal-dan-harga", 4, ["Dari modal ke harga jual", "From cost to price"], [
          p("Laba adalah harga jual dikurangi modal. Margin adalah laba dibagi harga jual.", "Profit is price minus cost. Margin is profit divided by price."),
          sheet(table("Produk|Modal|Jual|Laba|Margin\nBrownies|18000|30000|=C2-B2|=D2/C2"), "E2", ["Ubah harga jual menjadi 36000 dan lihat marginnya.", "Change the price to 36000 and watch the margin."], { B2: "idr", C2: "idr", D2: "idr", E2: "pct" }),
        ]),
        drill("modal-porsi", 5, ["Modal satu porsi", "Cost per portion"], "hpp-porsi"),
        drill("margin", 5, ["Margin tiap produk", "Margin per product"], "margin-produk"),
      ]],
      [["Uang masuk dan keluar", "Money in and out"], [
        read("saldo", 3, ["Saldo yang berjalan sendiri", "A balance that runs itself"], [
          p("Saldo hari ini adalah saldo sebelumnya, ditambah uang masuk, dikurangi uang keluar.", "Today's balance is the previous balance plus money in minus money out."),
          sheet(table("Masuk|Keluar|Saldo\n||500000\n200000||=C2+A3-B3\n|150000|=C3+A4-B4"), "C4", ["Tambahkan uang masuk di `A4`.", "Add money in at `A4`."], span("ABC", 2, 4, "idr")),
        ]),
        drill("buku-kas", 7, ["Buku kas dengan saldo berjalan", "A cash book with a running balance"], "saldo-berjalan"),
      ]],
      [["Keputusan besar", "Big decisions"], [
        read("titik-impas", 4, ["Apa itu titik impas", "What break even means"], [
          p("Titik impas adalah jumlah penjualan saat biaya tetap tepat tertutup. Setelah itu baru untung.", "Break even is the number of sales that exactly covers the fixed cost. Profit starts after that."),
          sheet(table("Biaya tetap|1000000\nLaba per buah|8000\nImpas|=ROUNDUP(B1/B2,0)"), "B3", ["Naikkan laba per buah dan lihat impasnya turun.", "Raise the profit per item and watch the target fall."]),
        ]),
        drill("impas-kopi", 6, ["Titik impas jualan kopi", "Break even for a coffee cart"], "bep-unit"),
        drill("cicilan", 8, ["Bandingkan cicilan", "Compare instalments"], "cicilan-flat"),
        quiz("kuis-keuangan", ["Kuis: untung atau tidak", "Quiz: profit or not"], [
          ask(["Modal 6.000 dan harga jual 10.000. Berapa marginnya?", "Cost 6,000 and price 10,000. What is the margin?"], [["40%", "40%"], ["60%", "60%"], ["67%", "67%"]], 0, ["Laba 4.000 dibagi harga jual 10.000.", "A profit of 4,000 divided by the price of 10,000."]),
          ask(["Hasil titik impas 409,1. Berapa yang harus terjual?", "Break even is 409.1. How many must be sold?"], [["409", "409"], ["410", "410"], ["400", "400"]], 1, ["Dibulatkan ke atas supaya biaya benar-benar tertutup.", "Round up so the cost is fully covered."]),
        ]),
      ]],
    ]),

  course("excel-untuk-hr", "red", "=COUNTA(B2:F2)", ["Excel untuk HR", "Excel for HR"],
    ["Absensi, cuti, lembur, dan kontrak tanpa hitung manual.", "Attendance, leave, overtime, and contracts without manual counting."],
    [["Merekap absensi", "Summarise attendance"], ["Menghitung lembur dan cuti", "Work out overtime and leave"], ["Memantau kontrak", "Track contracts"]],
    [
      [["Kehadiran", "Attendance"], [
        read("tanggal-dan-masa", 4, ["Menghitung selisih tanggal", "The gap between dates"], [
          p("Tanggal bisa dikurangkan. Hasilnya jumlah hari.", "Dates can be subtracted. The result is a number of days."),
          sheet(table("Masuk|Sampai|Hari|Tahun\n2022-02-01|2026-12-31|=B2-A2|=INT(C2/365)"), "D2", ["Ubah tanggal masuk menjadi `2016-02-01`.", "Change the start date to `2016-02-01`."], { A2: "date", B2: "date" }),
        ]),
        drill("masa-kerja", 5, ["Masa kerja dalam tahun", "Years of service"], "masa-kerja"),
        drill("rekap-hadir", 5, ["Rekap hadir seminggu", "Weekly attendance"], "rekap-hadir"),
      ]],
      [["Lembur dan cuti", "Overtime and leave"], [
        read("tahan-minus", 3, ["Menahan angka minus", "Keeping numbers above zero"], [
          p("`MAX(0, angka)` memberi 0 bila angkanya minus. Praktis untuk lembur dan denda.", "`MAX(0, number)` gives 0 when the number is negative. Handy for overtime and fines."),
          sheet(table("Jam|Lembur\n10|=MAX(0,A2-8)\n6|=MAX(0,A3-8)"), "B3", ["Ubah `A3` menjadi 9.", "Change `A3` to 9."]),
        ]),
        drill("lembur", 6, ["Bayar lembur tanpa minus", "Overtime that never goes negative"], "lembur-jam"),
        drill("sisa-cuti", 6, ["Sisa cuti karyawan", "Remaining leave"], "sisa-cuti"),
      ]],
      [["Kontrak", "Contracts"], [
        drill("kontrak", 7, ["Kontrak yang segera habis", "Contracts about to end"], "kontrak-habis"),
        quiz("kuis-hr", ["Kuis: tanggal dan syarat", "Quiz: dates and rules"], [
          ask(["Apa hasil `=MAX(0,5-8)`?", "What is `=MAX(0,5-8)`?"], [["-3", "-3"], ["0", "0"], ["3", "3"]], 1, ["0 lebih besar dari minus 3.", "0 is greater than minus 3."]),
          ask(["Dua tanggal dikurangkan. Apa hasilnya?", "What do you get when you subtract two dates?"], [["Jumlah hari", "Number of days"], ["Jumlah bulan", "Number of months"], ["Error", "An error"]], 0, ["Excel menyimpan tanggal sebagai hitungan hari.", "Excel stores dates as a count of days."]),
        ]),
      ]],
    ]),

  course("toko-online", "amber", "=ROUNDUP(B2,0)", ["Excel untuk Toko Online", "Excel for Online Shops"],
    ["Hitung potongan, ongkir, promo, dan stok dari satu file.", "Handle fees, shipping, promos, and stock in one file."],
    [["Menghitung uang bersih", "Work out net income"], ["Merancang promo", "Plan a promo"], ["Membaca kode SKU", "Read SKU codes"]],
    [
      [["Uang yang benar-benar masuk", "What you really receive"], [
        read("biaya-tersembunyi", 3, ["Biaya di balik harga", "The cost behind the price"], [
          p("Satu sel biaya bisa dipakai semua produk. Kuncinya tanda dolar.", "One fee cell can serve every product. The dollar sign is the key."),
          sheet({ ...table("Produk|Harga|Diterima\nKaos|90000|=B2*(1-$E$1)\nJaket|210000|=B3*(1-$E$1)"), D1: "Biaya", E1: "6%" }, "C2", ["Ubah biaya di `E1` menjadi `10%`.", "Change the fee in `E1` to `10%`."], { ...span("BC", 2, 3, "idr"), E1: "pct" }),
        ]),
        drill("potongan", 5, ["Potongan marketplace", "Marketplace fees"], "biaya-marketplace"),
        drill("ongkir", 5, ["Ongkir dibulatkan ke atas", "Shipping rounded up"], "ongkir-berat"),
      ]],
      [["Promo yang aman", "Safe promos"], [
        read("batas-diskon", 3, ["Diskon dengan batas", "Capped discounts"], [
          p("`MIN` memilih angka terkecil, jadi potongan tidak pernah melewati batas.", "`MIN` picks the smaller number, so the discount never passes the cap."),
          sheet(table("Belanja|Potongan\n100000|=MIN(A2*20%,50000)\n600000|=MIN(A3*20%,50000)"), "B3", ["Coba belanja 250000.", "Try a total of 250000."], span("AB", 2, 3, "idr")),
        ]),
        drill("promo", 6, ["Diskon dengan batas", "A capped discount"], "diskon-maksimal"),
        drill("rating", 7, ["Rating toko sebenarnya", "The real shop rating"], "rating-toko"),
      ]],
      [["Data produk", "Product data"], [
        drill("sku", 6, ["Baca kode SKU", "Read an SKU code"], "pecah-sku"),
        quiz("kuis-toko", ["Kuis: angka toko", "Quiz: shop numbers"], [
          ask(["Berat 2,1 kg ditagih berapa kg?", "How many kg are charged for 2.1 kg?"], [["2", "2"], ["3", "3"], ["2,5", "2.5"]], 1, ["Ekspedisi membulatkan ke atas.", "Couriers round up."]),
          ask(["Apa hasil `=MIN(80000,50000)`?", "What is `=MIN(80000,50000)`?"], [["80000", "80000"], ["130000", "130000"], ["50000", "50000"]], 2, ["`MIN` mengambil yang terkecil.", "`MIN` takes the smallest."]),
        ]),
      ]],
    ]),

  course("pencarian-lanjutan", "blue", "=INDEX(B2:D4,2)", ["Pencarian Tingkat Lanjut", "Advanced Lookup"],
    ["Cari data dua arah, berjenjang, dan dengan dua kunci.", "Search in two directions, by tier, and with two keys."],
    [["Mencari baris dan kolom sekaligus", "Search rows and columns together"], ["Menangani data yang tidak ada", "Handle missing data"], ["Memakai kunci gabungan", "Use combined keys"]],
    [
      [["Pencarian yang rapi", "Clean lookups"], [
        read("data-tidak-ada", 3, ["Saat datanya tidak ada", "When the data is missing"], [
          p("`IFNA` mengganti `#N/A` dengan teks pilihanmu.", "`IFNA` replaces `#N/A` with your own text."),
          sheet(table('Kode|Nama||Cari|Hasil\nA|Anggur||C|=IFNA(VLOOKUP(D2,A2:B3,2,FALSE),"Tidak ada")\nB|Belimbing'), "E2", ["Ganti `D2` menjadi `B`.", "Change `D2` to `B`."]),
        ]),
        drill("kode-baru", 6, ["Kode yang belum terdaftar", "Codes not on the list yet"], "ifna-kode-baru"),
        drill("mendatar", 5, ["Target per bulan", "Monthly target"], "hlookup-target"),
      ]],
      [["Dua arah dan berjenjang", "Two way and tiered"], [
        read("index-match", 5, ["INDEX dan MATCH bekerja sama", "INDEX and MATCH together"], [
          p("`MATCH` memberi posisi. `INDEX` mengambil isi di posisi itu.", "`MATCH` gives a position. `INDEX` reads what is there."),
          sheet(table("Ukuran|Putih|Hitam||Cari|Hasil\nS|50|55||M|=MATCH(E2,A2:A3,0)\nM|60|65||Hitam|=INDEX(B2:C3,F2,MATCH(E3,B1:C1,0))"), "F3", ["Ganti `E3` menjadi `Putih`.", "Change `E3` to `Putih`."]),
        ]),
        drill("dua-arah", 8, ["Harga dari dua arah", "A two way lookup"], "index-dua-arah"),
        drill("jenjang", 8, ["Diskon menurut jumlah", "Volume discount"], "diskon-jenjang"),
      ]],
      [["Kunci gabungan", "Combined keys"], [
        drill("dua-kunci", 9, ["Cari dengan dua kunci", "Look up with two keys"], "kunci-gabungan"),
        quiz("kuis-cari", ["Kuis: pilih cara mencari", "Quiz: choose the lookup"], [
          ask(["Tabel tarif berjenjang memakai argumen terakhir apa?", "Which last argument suits a tiered table?"], [["TRUE", "TRUE"], ["FALSE", "FALSE"], ["0", "0"]], 0, ["`TRUE` mengambil batas terdekat di bawahnya.", "`TRUE` takes the nearest lower limit."]),
          ask(["Apa yang diberikan `MATCH`?", "What does `MATCH` return?"], [["Isi sel", "The cell content"], ["Posisi", "A position"], ["Jumlah data", "A count"]], 1, ["Isinya diambil oleh `INDEX`.", "`INDEX` reads the content."]),
        ]),
      ]],
    ]),
];
