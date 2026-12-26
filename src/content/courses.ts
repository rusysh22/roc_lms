import { span, table, type Course } from "./types";

const shop = table(
  "Barang|Jumlah|Harga\nPulpen|12|4000\nBuku|5|15000\nPenggaris|8|6500",
);

/** First three courses. More live in more-courses.ts and cases.ts. */
export const baseCourses: Course[] = [
  {
    slug: "excel-dari-nol", kind: "course", color: "green", cover: "=B2*C2",
    title: { id: "Excel dari Nol", en: "Excel from Zero" },
    summary: { id: "Mulai dari mengenal sel sampai membuat rekap sendiri dengan rumus yang tidak rusak saat ditarik.", en: "Start with cells and end with your own summary, using formulas that survive being filled down." },
    outcomes: [
      { id: "Menulis rumus dan membaca alamat sel", en: "Write formulas and read cell addresses" },
      { id: "Memakai SUM, AVERAGE, COUNT, MAX, dan MIN", en: "Use SUM, AVERAGE, COUNT, MAX, and MIN" },
      { id: "Mengunci alamat dengan tanda dolar", en: "Lock addresses with the dollar sign" },
    ],
    modules: [
      {
        title: { id: "Kenalan dengan lembar kerja", en: "Meet the worksheet" }, free: true,
        lessons: [
          { slug: "sel-dan-alamat", type: "read", minutes: 3, title: { id: "Sel dan alamatnya", en: "Cells and their addresses" }, blocks: [
            { k: "p", text: { id: "Lembar kerja adalah kisi. Kolom memakai huruf, baris memakai angka. Pertemuan keduanya disebut sel, dan namanya gabungan dari huruf dan angka itu.", en: "A worksheet is a grid. Columns use letters and rows use numbers. Where they meet is a cell, named after both." } },
            { k: "sheet", cells: shop, formats: span("C", 2, 4, "idr"), select: "B3", caption: { id: "Sel yang terpilih adalah `B3`, isinya 5. Klik sel lain dan perhatikan alamatnya di kiri atas.", en: "The selected cell is `B3` and it holds 5. Click other cells and watch the address at the top left." } },
            { k: "h", text: { id: "Rentang", en: "Ranges" } },
            { k: "p", text: { id: "Beberapa sel yang berdampingan disebut rentang. Tulis sel pertama, titik dua, lalu sel terakhir. Jadi `B2:B4` berarti tiga sel jumlah barang.", en: "Neighbouring cells form a range. Write the first cell, a colon, then the last cell. So `B2:B4` means the three quantity cells." } },
            { k: "tip", text: { id: "Seret dari satu sel ke sel lain untuk memilih rentang. Di keyboard, tahan Shift lalu tekan panah.", en: "Drag from one cell to another to select a range. On a keyboard, hold Shift and press an arrow." } },
          ] },
          { slug: "rumus-pertama", type: "read", minutes: 4, title: { id: "Rumus pertamamu", en: "Your first formula" }, blocks: [
            { k: "p", text: { id: "Semua rumus diawali tanda sama dengan. Tanpa tanda itu, Excel menganggap isinya teks biasa.", en: "Every formula starts with an equals sign. Without it, Excel treats the content as plain text." } },
            { k: "sheet", cells: { ...shop, D1: "Total", D2: "=B2*C2" }, formats: span("CD", 2, 4, "idr"), select: "D2", caption: { id: "`D2` berisi `=B2*C2`. Ubah jumlah pulpen di `B2`, totalnya ikut berubah.", en: "`D2` holds `=B2*C2`. Change the pen quantity in `B2` and the total follows." } },
            { k: "p", text: { id: "Rumus menunjuk alamat, bukan angkanya. Karena itu hasilnya selalu mengikuti data terbaru.", en: "The formula points to addresses, not numbers. That is why the result always follows the latest data." } },
            { k: "h", text: { id: "Tanda hitung", en: "Operators" } },
            { k: "p", text: { id: "Tambah `+`, kurang `-`, kali `*`, bagi `/`, pangkat `^`. Perkalian dan pembagian dihitung lebih dulu, sama seperti matematika biasa. Pakai kurung bila urutannya perlu diubah.", en: "Add `+`, subtract `-`, multiply `*`, divide `/`, power `^`. Multiplication and division run first, as in ordinary maths. Use brackets to change the order." } },
          ] },
          { slug: "latihan-total-belanja", type: "practice", minutes: 5, title: { id: "Latihan: total belanja", en: "Practice: shopping total" }, exercise: "hitung-belanja" },
          { slug: "kuis-dasar", type: "quiz", minutes: 3, title: { id: "Kuis: dasar lembar kerja", en: "Quiz: worksheet basics" }, questions: [
            { q: { id: "Sel di kolom C baris 7 bernama apa?", en: "What is the cell in column C, row 7 called?" }, options: [{ id: "7C", en: "7C" }, { id: "C7", en: "C7" }, { id: "C:7", en: "C:7" }], answer: 1, why: { id: "Huruf kolom selalu ditulis lebih dulu.", en: "The column letter always comes first." } },
            { q: { id: "Apa hasil `=2+3*4`?", en: "What is the result of `=2+3*4`?" }, options: [{ id: "20", en: "20" }, { id: "24", en: "24" }, { id: "14", en: "14" }], answer: 2, why: { id: "Perkalian dihitung dulu, jadi 3 kali 4 lalu ditambah 2.", en: "Multiplication runs first: 3 times 4, then plus 2." } },
            { q: { id: "Kamu mengetik `B2*C2` tanpa sama dengan. Apa yang muncul?", en: "You type `B2*C2` without the equals sign. What appears?" }, options: [{ id: "Hasil perkaliannya", en: "The product" }, { id: "Pesan error", en: "An error" }, { id: "Teks B2*C2", en: "The text B2*C2" }], answer: 2, why: { id: "Tanpa tanda sama dengan, isinya dianggap teks.", en: "Without the equals sign it is treated as text." } },
          ] },
        ],
      },
      {
        title: { id: "Fungsi yang dipakai setiap hari", en: "Everyday functions" },
        lessons: [
          { slug: "mengenal-sum", type: "read", minutes: 3, title: { id: "SUM dan rentang", en: "SUM and ranges" }, blocks: [
            { k: "p", text: { id: "Menjumlahkan tiga sel dengan tanda tambah masih mudah. Untuk tiga ratus sel, pakai `SUM` dan satu rentang.", en: "Adding three cells with plus signs is easy. For three hundred cells, use `SUM` with one range." } },
            { k: "sheet", cells: table("Hari|Pengunjung\nSenin|120\nSelasa|98\nRabu|143\nTotal|=SUM(B2:B4)"), select: "B5", caption: { id: "Klik dua kali `B5` untuk melihat rentang yang dipakai.", en: "Double click `B5` to see the range it uses." } },
            { k: "tip", text: { id: "Excel dengan pengaturan Indonesia memakai titik koma sebagai pemisah argumen. Di sini keduanya diterima.", en: "Excel with Indonesian settings separates arguments with a semicolon. Both styles work here." } },
          ] },
          { slug: "latihan-sum", type: "practice", minutes: 4, title: { id: "Latihan: omzet empat bulan", en: "Practice: four months of revenue" }, exercise: "sum-toko-kelontong" },
          { slug: "rata-rata-dan-hitung", type: "read", minutes: 4, title: { id: "Rata-rata, jumlah data, dan nilai ekstrem", en: "Averages, counts, and extremes" }, blocks: [
            { k: "p", text: { id: "`AVERAGE`, `COUNT`, `MAX`, dan `MIN` ditulis persis seperti `SUM`. Kalau kamu bisa satu, kamu bisa semuanya.", en: "`AVERAGE`, `COUNT`, `MAX`, and `MIN` are written exactly like `SUM`. Learn one and you know them all." } },
            { k: "sheet", cells: table("Hari|Suhu||Ukuran|Hasil\nSenin|31||Rata-rata|=AVERAGE(B2:B6)\nSelasa|33||Jumlah angka|=COUNT(B2:B6)\nRabu|libur||Tertinggi|=MAX(B2:B6)\nKamis|30||Terendah|=MIN(B2:B6)\nJumat|34"), select: "E2", caption: { id: "Rabu berisi teks, jadi tidak ikut dihitung. Ganti dengan angka dan lihat semua hasil berubah.", en: "Wednesday holds text, so it is ignored. Replace it with a number and watch every result change." } },
            { k: "p", text: { id: "`COUNT` hanya menghitung angka. Untuk menghitung semua sel yang terisi, pakai `COUNTA`.", en: "`COUNT` only counts numbers. To count every filled cell, use `COUNTA`." } },
          ] },
          { slug: "latihan-max-min", type: "practice", minutes: 5, title: { id: "Latihan: rentang harga", en: "Practice: price range" }, exercise: "max-min-harga" },
          { slug: "latihan-kehadiran", type: "practice", minutes: 5, title: { id: "Latihan: siapa yang sudah bayar", en: "Practice: who has paid" }, exercise: "count-kehadiran" },
        ],
      },
      {
        title: { id: "Rumus yang aman ditarik", en: "Formulas that fill safely" },
        lessons: [
          { slug: "alamat-absolut", type: "read", minutes: 5, title: { id: "Mengunci alamat dengan dolar", en: "Locking addresses with dollars" }, blocks: [
            { k: "p", text: { id: "Saat rumus ditarik ke bawah, alamat di dalamnya ikut bergeser. Biasanya itu yang kamu mau, kecuali untuk sel yang dipakai bersama seperti kurs atau diskon.", en: "When you fill a formula down, its addresses move too. That is usually what you want, except for shared cells such as an exchange rate or a discount." } },
            { k: "sheet", cells: { A1: "Kurs", B1: "16000", ...table("Barang|USD|Rupiah\nKeyboard|45|=B4*$B$1\nMouse|20|=B5*$B$1\nMonitor|150", 3) }, formats: { B1: "num", ...span("C", 4, 6, "idr") }, select: "C5", caption: { id: "Pilih `C5` lalu tarik pojoknya ke `C6`. Alamat `B5` bergeser, `$B$1` tetap.", en: "Select `C5` and drag its corner to `C6`. The `B5` address moves, `$B$1` stays." } },
            { k: "tip", text: { id: "Tanda dolar di depan huruf mengunci kolom, di depan angka mengunci baris. Di Excel, tekan F4 saat menulis alamat untuk berganti di antara keduanya.", en: "A dollar before the letter locks the column, before the number locks the row. In Excel, press F4 while typing an address to switch between them." } },
          ] },
          { slug: "latihan-diskon", type: "practice", minutes: 6, title: { id: "Latihan: satu diskon untuk semua", en: "Practice: one discount for all" }, exercise: "diskon-absolut" },
          { slug: "latihan-peringkat", type: "practice", minutes: 6, title: { id: "Latihan: peringkat tim", en: "Practice: team ranking" }, exercise: "rank-sales" },
        ],
      },
    ],
  },
  {
    slug: "logika-dan-pencarian", kind: "course", color: "blue", cover: "=IF(A1>75,1,0)",
    title: { id: "Logika dan Pencarian", en: "Logic and Lookup" },
    summary: { id: "Buat tabel yang mengambil keputusan dan menemukan data sendiri. Ini kemampuan yang paling sering ditanyakan saat wawancara admin dan analis.", en: "Build tables that decide and find data on their own. These skills come up most in admin and analyst interviews." },
    outcomes: [
      { id: "Membuat keputusan dengan IF dan AND", en: "Make decisions with IF and AND" },
      { id: "Merekap dengan SUMIF, SUMIFS, dan COUNTIF", en: "Summarise with SUMIF, SUMIFS, and COUNTIF" },
      { id: "Mengambil data dengan VLOOKUP, XLOOKUP, dan INDEX MATCH", en: "Fetch data with VLOOKUP, XLOOKUP, and INDEX MATCH" },
    ],
    modules: [
      {
        title: { id: "Biarkan Excel memutuskan", en: "Let Excel decide" }, free: true,
        lessons: [
          { slug: "mengenal-if", type: "read", minutes: 4, title: { id: "Cara IF berpikir", en: "How IF thinks" }, blocks: [
            { k: "p", text: { id: "`IF` mengajukan satu pertanyaan yang jawabannya benar atau salah. Bila benar, ia menampilkan hasil pertama. Bila salah, hasil kedua.", en: "`IF` asks one question that is either true or false. If true, it shows the first result. If false, the second." } },
            { k: "sheet", cells: table('Barang|Stok|Status\nBeras|4|=IF(B2<10,"Beli","Cukup")\nGula|25|=IF(B3<10,"Beli","Cukup")\nKopi|10|=IF(B4<10,"Beli","Cukup")'), select: "C2", caption: { id: "Ubah stok beras menjadi 12 dan lihat statusnya.", en: "Change the rice stock to 12 and watch the status." } },
            { k: "p", text: { id: "Perhatikan kopi. Stoknya tepat 10, dan `10<10` salah, jadi statusnya Cukup. Kalau batasnya ikut dihitung, pakai `<=`.", en: "Look at the coffee. Its stock is exactly 10, and `10<10` is false, so the status is Cukup. To include the limit, use `<=`." } },
          ] },
          { slug: "latihan-if", type: "practice", minutes: 5, title: { id: "Latihan: lulus atau remedial", en: "Practice: pass or retake" }, exercise: "if-lulus" },
          { slug: "kuis-if", type: "quiz", minutes: 3, title: { id: "Kuis: membaca IF", en: "Quiz: reading IF" }, questions: [
            { q: { id: "`A1` berisi 50. Apa hasil `=IF(A1>50,\"Ya\",\"Tidak\")`?", en: "`A1` holds 50. What does `=IF(A1>50,\"Ya\",\"Tidak\")` return?" }, options: [{ id: "Ya", en: "Ya" }, { id: "Tidak", en: "Tidak" }, { id: "Error", en: "An error" }], answer: 1, why: { id: "50 tidak lebih besar dari 50.", en: "50 is not greater than 50." } },
            { q: { id: "Kapan `AND` menghasilkan benar?", en: "When does `AND` return true?" }, options: [{ id: "Saat semua syarat benar", en: "When every condition is true" }, { id: "Saat salah satu syarat benar", en: "When one condition is true" }, { id: "Saat tidak ada syarat yang benar", en: "When no condition is true" }], answer: 0, why: { id: "Untuk salah satu syarat saja, pakai `OR`.", en: "For just one condition, use `OR`." } },
          ] },
        ],
      },
      {
        title: { id: "Syarat dan rekap", en: "Conditions and summaries" },
        lessons: [
          { slug: "latihan-and", type: "practice", minutes: 6, title: { id: "Latihan: syarat ongkir gratis", en: "Practice: free shipping rule" }, exercise: "and-syarat-promo" },
          { slug: "mengenal-sumif", type: "read", minutes: 5, title: { id: "Merekap dengan SUMIF", en: "Summarising with SUMIF" }, blocks: [
            { k: "p", text: { id: "`SUMIF` menjumlahkan baris yang cocok dengan satu syarat. Ia butuh tiga hal: kolom yang dicek, syaratnya, dan kolom yang dijumlahkan.", en: "`SUMIF` adds the rows that match one condition. It needs three things: the column to check, the criterion, and the column to add." } },
            { k: "sheet", cells: table('Tim|Poin||Tim|Total\nMerah|10||Merah|=SUMIF(A2:A5,D2,B2:B5)\nBiru|15||Biru|=SUMIF(A2:A5,D3,B2:B5)\nMerah|20\nBiru|5'), select: "E2", caption: { id: "Ganti salah satu tim di kolom `A`. Totalnya langsung berpindah.", en: "Change a team in column `A`. The total moves right away." } },
            { k: "p", text: { id: "`COUNTIF` dan `AVERAGEIF` bekerja dengan cara yang sama. Untuk lebih dari satu syarat, pakai versi dengan akhiran S seperti `SUMIFS`.", en: "`COUNTIF` and `AVERAGEIF` work the same way. For more than one condition, use the versions ending in S such as `SUMIFS`." } },
          ] },
          { slug: "latihan-sumif", type: "practice", minutes: 6, title: { id: "Latihan: total per kategori", en: "Practice: total by category" }, exercise: "sumif-kategori" },
          { slug: "latihan-sumifs", type: "practice", minutes: 7, title: { id: "Latihan: dua syarat sekaligus", en: "Practice: two conditions at once" }, exercise: "sumifs-dua-syarat" },
        ],
      },
      {
        title: { id: "Menemukan data", en: "Finding data" },
        lessons: [
          { slug: "mengenal-vlookup", type: "read", minutes: 5, title: { id: "VLOOKUP dan XLOOKUP", en: "VLOOKUP and XLOOKUP" }, blocks: [
            { k: "p", text: { id: "Bayangkan mencari nomor di buku telepon. Kamu menelusuri kolom nama ke bawah, lalu bergeser ke kanan untuk membaca nomornya. `VLOOKUP` melakukan hal yang sama.", en: "Think of a phone book. You scan down the names, then move right to read the number. `VLOOKUP` does the same." } },
            { k: "sheet", cells: table("Kode|Kota||Cari|Hasil\nBDG|Bandung||SBY|=VLOOKUP(D2,A2:B4,2,FALSE)\nJKT|Jakarta||JKT|=XLOOKUP(D3,A2:A4,B2:B4)\nSBY|Surabaya"), select: "E2", caption: { id: "Ganti kode di `D2`. Coba juga kode yang tidak ada di daftar.", en: "Change the code in `D2`. Try a code that is not on the list too." } },
            { k: "p", text: { id: "Kode yang tidak ditemukan menghasilkan `#N/A`. Itu bukan kesalahan rumus, artinya datanya memang tidak ada.", en: "A code that is not found gives `#N/A`. The formula is fine, the data is simply not there." } },
            { k: "tip", text: { id: "`XLOOKUP` lebih baru dan bisa mencari ke arah mana pun, tetapi hanya ada di Excel 2021 dan Microsoft 365. Kuasai keduanya.", en: "`XLOOKUP` is newer and searches in any direction, but only exists in Excel 2021 and Microsoft 365. Learn both." } },
          ] },
          { slug: "latihan-vlookup", type: "practice", minutes: 6, title: { id: "Latihan: harga dari kode", en: "Practice: price from a code" }, exercise: "vlookup-harga" },
          { slug: "latihan-xlookup", type: "practice", minutes: 6, title: { id: "Latihan: pesan cadangan", en: "Practice: a fallback message" }, exercise: "xlookup-default" },
          { slug: "latihan-index-match", type: "practice", minutes: 8, title: { id: "Latihan: mencari ke kiri", en: "Practice: looking to the left" }, exercise: "index-match-kiri" },
          { slug: "proyek-slip-gaji", type: "practice", minutes: 15, title: { id: "Proyek: hitung gaji tim", en: "Project: team payroll" }, exercise: "kasus-slip-gaji" },
        ],
      },
    ],
  },
  {
    slug: "rapikan-data", kind: "course", color: "amber", cover: "=TRIM(A2)",
    title: { id: "Rapikan Data Berantakan", en: "Clean Up Messy Data" },
    summary: { id: "Data nyata jarang rapi. Pelajari cara membersihkan nama, kode, nomor, dan tanggal tanpa mengetik ulang.", en: "Real data is rarely tidy. Learn to clean names, codes, numbers, and dates without retyping." },
    outcomes: [
      { id: "Merapikan spasi dan huruf besar", en: "Fix spacing and capitals" },
      { id: "Memecah dan menggabungkan teks", en: "Split and join text" },
      { id: "Menghitung tanggal dan membulatkan angka", en: "Calculate dates and round numbers" },
    ],
    modules: [
      {
        title: { id: "Teks yang seragam", en: "Consistent text" }, free: true,
        lessons: [
          { slug: "spasi-dan-huruf", type: "read", minutes: 4, title: { id: "Spasi dan huruf besar", en: "Spaces and capitals" }, blocks: [
            { k: "p", text: { id: "Bagi Excel, teks dengan spasi tambahan adalah teks yang berbeda. Inilah penyebab paling umum pencarian gagal padahal datanya terlihat sama.", en: "To Excel, text with an extra space is different text. This is the most common reason a lookup fails while the data looks identical." } },
            { k: "sheet", cells: { A1: "Asli", B1: "Panjang", C1: "Rapi", A2: " sari ", B2: "=LEN(A2)", C2: "=PROPER(TRIM(A2))", A3: "SARI", B3: "=LEN(A3)", C3: "=PROPER(TRIM(A3))" }, select: "C2", caption: { id: "`LEN` menunjukkan spasi yang tidak terlihat. `TRIM` membuangnya.", en: "`LEN` reveals the spaces you cannot see. `TRIM` removes them." } },
            { k: "p", text: { id: "`UPPER` membuat semua huruf besar, `LOWER` semua kecil, dan `PROPER` hanya huruf depan tiap kata.", en: "`UPPER` makes everything capital, `LOWER` everything small, and `PROPER` only the first letter of each word." } },
          ] },
          { slug: "latihan-trim", type: "practice", minutes: 5, title: { id: "Latihan: rapikan nama", en: "Practice: clean names" }, exercise: "trim-nama" },
        ],
      },
      {
        title: { id: "Memecah dan menggabung", en: "Split and join" },
        lessons: [
          { slug: "latihan-left-right", type: "practice", minutes: 5, title: { id: "Latihan: bongkar nomor faktur", en: "Practice: split an invoice number" }, exercise: "left-kode-cabang" },
          { slug: "latihan-mid", type: "practice", minutes: 6, title: { id: "Latihan: tahun di tengah", en: "Practice: year in the middle" }, exercise: "mid-tahun" },
          { slug: "latihan-gabung", type: "practice", minutes: 6, title: { id: "Latihan: gabungkan alamat", en: "Practice: join an address" }, exercise: "gabung-alamat" },
          { slug: "latihan-telepon", type: "practice", minutes: 7, title: { id: "Latihan: nomor telepon", en: "Practice: phone numbers" }, exercise: "substitute-telepon" },
        ],
      },
      {
        title: { id: "Tanggal, angka, dan proyek", en: "Dates, numbers, and a project" },
        lessons: [
          { slug: "tanggal-adalah-angka", type: "read", minutes: 4, title: { id: "Tanggal adalah angka", en: "Dates are numbers" }, blocks: [
            { k: "p", text: { id: "Excel menyimpan tanggal sebagai jumlah hari sejak tahun 1900. Tampilannya saja yang berbentuk tanggal, jadi kamu bisa menambah dan menguranginya.", en: "Excel stores dates as the number of days since 1900. Only the display looks like a date, so you can add and subtract them." } },
            { k: "sheet", cells: { A1: "Mulai", B1: "2026-03-01", A2: "Selesai", B2: "2026-03-29", A3: "Lama (hari)", B3: "=B2-B1", A4: "Bulan selesai", B4: "=MONTH(B2)" }, formats: { B1: "date", B2: "date" }, select: "B3", caption: { id: "Ganti tanggal selesai dengan format tahun-bulan-hari, misalnya `2026-04-15`.", en: "Change the end date using year-month-day, for example `2026-04-15`." } },
          ] },
          { slug: "latihan-jatuh-tempo", type: "practice", minutes: 6, title: { id: "Latihan: jatuh tempo", en: "Practice: due dates" }, exercise: "tanggal-jatuh-tempo" },
          { slug: "latihan-pajak", type: "practice", minutes: 5, title: { id: "Latihan: bulatkan PPN", en: "Practice: round the tax" }, exercise: "round-pajak" },
          { slug: "proyek-pelanggan", type: "practice", minutes: 15, title: { id: "Proyek: bersihkan data pelanggan", en: "Project: clean customer data" }, exercise: "kasus-data-pelanggan" },
        ],
      },
    ],
  },
];

