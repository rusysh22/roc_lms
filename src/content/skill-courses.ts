import { ask, course, drill, h, keys, lab, p, quiz, read, sheet, tip } from "./make";
import { table, type Course } from "./types";

const sales = "Bulan|Kota|Kategori|Sales|Omzet\nJan|Solo|Minuman|Dewi|120\nJan|Kudus|Makanan|Bimo|340\nJan|Demak|Minuman|Sari|95\nFeb|Solo|Makanan|Dewi|210\nFeb|Kudus|Minuman|Bimo|180\nFeb|Demak|Makanan|Sari|260\nMar|Solo|Minuman|Dewi|150\nMar|Kudus|Makanan|Bimo|410\nMar|Demak|Minuman|Sari|130\nApr|Solo|Makanan|Agus|275\nApr|Kudus|Minuman|Bimo|225\nApr|Demak|Makanan|Agus|305";
const stock = "Barang|Gudang|Stok|Harga|Status\nBeras|Utara|40|74000|Aman\nGula|Selatan|8|16000|Kurang\nKopi|Utara|65|52000|Aman\nTeh|Selatan|12|9000|Kurang\nMinyak|Utara|25|34000|Aman\nSusu|Selatan|5|21000|Kurang\nTepung|Utara|52|13000|Aman";
const guests = "Nama|Kota|Email|Tiket\nDewi|Solo|dewi@email.com|2\nBimo|Kudus|bimo@email.com|1\nDewi|Solo|dewi@email.com|2\nSari|Demak|sari@email.com|4\nAgus|Kudus|agus@email.com|3\nBimo|Kudus|bimo@email.com|1";
const months = "Bulan|Omzet|Biaya|Pengunjung\nJan|320|210|1800\nFeb|355|220|1950\nMar|300|240|1700\nApr|420|250|2300\nMei|465|255|2550\nJun|510|270|2700";
const channels = "Kanal|Pesanan|Rating\nMarketplace|540|4.6\nToko|260|4.8\nMedia sosial|150|4.4\nReseller|50|4.7";
const bills = "Faktur|Pelanggan|Nilai|Status|Hari\nF01|Toko Maju|450|Lunas|12\nF02|Kafe Senja|1200|Belum|45\nF03|Warung Ani|300|Belum|10\nF04|CV Karya|2100|Lunas|20\nF05|Toko Maju|800|Belum|38\nF06|Kafe Senja|650|Lunas|5";

/** Main features, conditional formatting, Pivot, charts, dashboards, shortcuts, and the expert level. */
export const skillCourses: Course[] = [
  course("fitur-utama", "teal", "Data > Filter", ["Fitur Utama Excel", "Excel's Main Features"],
    ["Urutkan, saring, dan rapikan data tanpa satu rumus pun.", "Sort, filter, and tidy data without a single formula."],
    [["Mengurutkan dan memfilter data", "Sort and filter data"], ["Membersihkan duplikat", "Clean up duplicates"], ["Membatasi isian dengan validasi", "Limit input with validation"]],
    [
      [["Menemukan data", "Finding data"], [
        read("filter-data", 5, ["Filter, menyembunyikan yang tidak perlu", "Filter, hide what you do not need"], [
          p("Filter tidak menghapus data. Baris yang tidak cocok hanya disembunyikan.", "A filter deletes nothing. Rows that do not match are only hidden."),
          p("Di Excel, pilih satu sel di dalam data, lalu buka `Data` dan tekan `Filter`. Panah kecil muncul di setiap judul kolom.", "In Excel, pick a cell inside the data, open `Data`, and press `Filter`. A small arrow appears in every header."),
          lab("filter", stock, ["Tampilkan barang yang stoknya lebih kecil dari 20.", "Show the items with a stock below 20."], { field: "Stok", op: "lt", value: "20" }),
          tip("Tekan `Ctrl + Shift + L` untuk memasang atau melepas filter.", "Press `Ctrl + Shift + L` to turn the filter on or off."),
        ]),
        read("urutkan-data", 4, ["Urutkan tanpa merusak baris", "Sort without breaking the rows"], [
          p("Saat mengurutkan, satu baris harus pindah bersama. Pilih satu sel saja, jangan satu kolom, supaya Excel mengenali seluruh tabel.", "When you sort, a whole row must move together. Select one cell, not one column, so Excel sees the whole table."),
          lab("filter", stock, ["Tampilkan barang di gudang `Utara`, urut dari harga termahal.", "Show the items in warehouse `Utara`, most expensive first."], { field: "Gudang", op: "is", value: "Utara", sort: "Harga", dir: "desc" }),
        ]),
        drill("subtotal", 6, ["Total yang ikut filter", "A total that follows the filter"], "subtotal-yang-tampil"),
      ]],
      [["Merapikan data", "Tidying data"], [
        read("hapus-duplikat", 5, ["Hapus duplikat dengan aman", "Remove duplicates safely"], [
          p("`Data`, lalu `Remove Duplicates`, menyimpan baris pertama dan menghapus kembarannya. Berbeda dengan filter, datanya benar-benar hilang.", "`Data`, then `Remove Duplicates`, keeps the first row and deletes the copies. Unlike a filter, the data is really gone."),
          tip("Salin dulu datanya ke sheet lain sebelum menghapus duplikat.", "Copy the data to another sheet before you remove duplicates."),
          lab("filter", guests, ["Hapus peserta kembar berdasarkan `Email`, lalu urutkan nama dari A.", "Remove repeated guests by `Email`, then sort the names from A."], { unique: "Email", sort: "Nama", dir: "asc" }),
        ]),
        read("isi-otomatis", 5, ["Flash Fill dan Text to Columns", "Flash Fill and Text to Columns"], [
          p("Flash Fill meniru contohmu. Ketik satu hasil, misalnya inisial dari sebuah nama, lalu tekan `Ctrl + E`.", "Flash Fill copies your example. Type one result, such as the initials of a name, then press `Ctrl + E`."),
          p("Text to Columns memecah satu kolom menjadi beberapa kolom menurut koma, spasi, atau tanda lain. Letaknya di menu `Data`.", "Text to Columns splits one column into several by comma, space, or another mark. You find it under `Data`."),
          tip("Flash Fill tidak ikut berubah saat datanya berubah. Pakai rumus bila datanya masih bergerak.", "Flash Fill does not update when the data changes. Use a formula if the data still moves."),
        ]),
        read("validasi-dan-freeze", 5, ["Validasi data dan judul yang tetap terlihat", "Data validation and headers that stay"], [
          p("Validasi data menolak isian yang salah. Pilih selnya, buka `Data`, lalu `Data Validation`. Pilihan `List` membuat daftar tarik turun.", "Data validation refuses wrong input. Select the cells, open `Data`, then `Data Validation`. The `List` choice makes a dropdown."),
          p("Freeze Panes menahan judul kolom saat kamu menggulir. Buka `View`, lalu `Freeze Panes`.", "Freeze Panes holds the headers while you scroll. Open `View`, then `Freeze Panes`."),
          tip("Taruh kursor di `B2` sebelum menekan Freeze Panes. Baris 1 dan kolom A akan tetap terlihat.", "Place the cursor in `B2` before Freeze Panes. Row 1 and column A will stay in view."),
        ]),
        quiz("kuis-fitur", ["Kuis: pilih fiturnya", "Quiz: pick the feature"], [
          ask(["Kamu ingin melihat transaksi Solo saja tanpa menghapus yang lain.", "You want to see only the Solo rows without deleting the rest."], [["Remove Duplicates", "Remove Duplicates"], ["Filter", "Filter"], ["Text to Columns", "Text to Columns"]], 1, ["Filter hanya menyembunyikan baris lain.", "A filter only hides the other rows."]),
          ask(["Apa yang membatasi sel agar hanya menerima `Lunas` atau `Belum`?", "What makes a cell accept only `Lunas` or `Belum`?"], [["Data Validation", "Data Validation"], ["Freeze Panes", "Freeze Panes"], ["Flash Fill", "Flash Fill"]], 0, ["Pilihan List di Data Validation membuat daftar isian.", "The List choice in Data Validation makes a dropdown."]),
        ]),
      ]],
    ]),

  course("format-bersyarat", "red", "=B2>=$F$1", ["Conditional Formatting", "Conditional Formatting"],
    ["Biarkan warna menunjukkan data yang perlu dilihat.", "Let colour point at the data that matters."],
    [["Mewarnai sel dengan aturan", "Colour cells with rules"], ["Membaca data bar dan skala warna", "Read data bars and colour scales"], ["Menulis aturan dengan rumus", "Write rules as formulas"]],
    [
      [["Aturan siap pakai", "Ready made rules"], [
        read("aturan-pertama", 5, ["Aturan warna pertamamu", "Your first colour rule"], [
          p("Conditional formatting mengubah warna sel menurut isinya. Saat angkanya berubah, warnanya ikut berubah.", "Conditional formatting colours a cell by its content. When the number changes, so does the colour."),
          p("Di Excel, pilih datanya, buka `Home`, lalu `Conditional Formatting`, `Highlight Cells Rules`.", "In Excel, select the data, open `Home`, then `Conditional Formatting`, `Highlight Cells Rules`."),
          lab("format", bills, ["Warnai merah nilai yang lebih besar dari 700.", "Colour the values above 700 in red."], { field: "Nilai", rule: "gt", a: "700", color: "red" }),
          tip("Pakai sedikit warna. Bila semuanya menyala, tidak ada yang terlihat.", "Use few colours. When everything glows, nothing stands out."),
        ]),
        read("teks-dan-kembar", 5, ["Teks dan data kembar", "Text and duplicates"], [
          p("Aturan juga bisa membaca teks. `Text that Contains` cocok untuk kolom status.", "Rules can read text too. `Text that Contains` suits a status column."),
          lab("format", bills, ["Warnai kuning satu baris penuh untuk faktur berstatus `Belum`.", "Colour the whole row yellow for invoices with the status `Belum`."], { field: "Status", rule: "contains", a: "Belum", color: "amber", whole: "row" }),
          lab("format", guests, ["Temukan email yang kembar dan warnai merah.", "Find the repeated emails and colour them red."], { field: "Email", rule: "dup", color: "red" }),
        ]),
        read("data-bar", 4, ["Batang data dan skala warna", "Data bars and colour scales"], [
          p("Batang data membuat angka mudah dibandingkan sekilas. Skala warna cocok untuk tabel yang padat.", "Data bars make numbers easy to compare at a glance. Colour scales suit dense tables."),
          lab("format", stock, ["Pasang batang data di kolom `Stok`.", "Add data bars to the `Stok` column."], { field: "Stok", rule: "bars" }),
          lab("format", bills, ["Tandai tiga nilai faktur teratas dengan hijau.", "Mark the top three invoice values in green."], { field: "Nilai", rule: "top", a: "3", color: "green" }),
        ]),
      ]],
      [["Aturan dengan rumus", "Rules with formulas"], [
        read("rumus-sebagai-aturan", 5, ["Rumus sebagai aturan", "A formula as the rule"], [
          p("Pilih `New Rule`, lalu `Use a formula`. Sel diwarnai saat rumusnya bernilai TRUE.", "Choose `New Rule`, then `Use a formula`. A cell is coloured when the formula is TRUE."),
          sheet(table("Tim|Skor|TRUE berarti berwarna|Batas|75\nA|82|=B2>=$E$1\nB|60|=B3>=$E$1\nC|75|=B4>=$E$1"), "C2", ["Ubah batas di `E1`. Jawaban TRUE langsung berpindah.", "Change the limit in `E1`. The TRUE answers move at once."]),
          tip("Untuk mewarnai satu baris penuh, kunci kolomnya saja, misalnya `$B2`.", "To colour a whole row, lock only the column, such as `$B2`."),
        ]),
        drill("target", 5, ["Aturan: capai target", "Rule: target reached"], "aturan-lewat-target"),
        drill("telat", 6, ["Aturan: telat bayar", "Rule: overdue"], "aturan-jatuh-tempo"),
        drill("kembar", 6, ["Aturan: data kembar", "Rule: duplicates"], "aturan-kembar"),
        quiz("kuis-warna", ["Kuis: aturan warna", "Quiz: colour rules"], [
          ask(["Rumus aturan harus menghasilkan apa?", "What must a rule formula return?"], [["Angka 100", "The number 100"], ["TRUE atau FALSE", "TRUE or FALSE"], ["Nama warna", "A colour name"]], 1, ["TRUE berarti sel diwarnai.", "TRUE means the cell is coloured."]),
          ask(["Aturan `=$D2=\"Belum\"` untuk `A2:E9` mewarnai apa?", "What does the rule `=$D2=\"Belum\"` on `A2:E9` colour?"], [["Kolom D saja", "Column D only"], ["Satu baris penuh", "The whole row"], ["Judul tabel", "The header"]], 1, ["Kolom D terkunci, jadi semua sel di baris itu membaca kolom D.", "Column D is locked, so every cell in the row reads column D."]),
        ]),
      ]],
    ]),

  course("pivot-table", "blue", "Insert > PivotTable", ["Pivot Table dari Dasar sampai Mahir", "Pivot Tables from Basic to Advanced"],
    ["Ringkas ribuan baris dalam beberapa geseran.", "Sum up thousands of rows with a few drags."],
    [["Menyusun baris, kolom, dan nilai", "Arrange rows, columns, and values"], ["Mengganti cara menghitung", "Change the calculation"], ["Menyaring dengan slicer", "Filter with a slicer"]],
    [
      [["Pivot pertama", "The first Pivot"], [
        read("kenalan-pivot", 5, ["Empat kotak yang perlu kamu kenal", "The four boxes to know"], [
          p("Pivot Table mengelompokkan data yang sama, lalu menghitungnya. Kamu hanya memilih kolom mana masuk ke kotak mana.", "A Pivot Table groups equal items and calculates them. You only choose which column goes in which box."),
          p("Di Excel, pilih satu sel di dalam data, buka `Insert`, lalu `PivotTable`.", "In Excel, select a cell inside the data, open `Insert`, then `PivotTable`."),
          lab("pivot", sales, ["Tampilkan jumlah `Omzet` untuk setiap `Kota`.", "Show the sum of `Omzet` for every `Kota`."], { rows: "Kota", vals: "Omzet", calc: "sum" }),
          tip("Data harus punya judul di setiap kolom dan tanpa baris kosong di tengahnya.", "Every column needs a header, with no empty row in the middle."),
        ]),
        read("baris-dan-kolom", 5, ["Dua arah sekaligus", "Two directions at once"], [
          p("Taruh satu kolom di Baris dan satu lagi di Kolom. Hasilnya tabel silang.", "Place one column in Rows and another in Columns. You get a cross table."),
          lab("pivot", sales, ["Tampilkan jumlah `Omzet` per `Bulan` ke bawah dan per `Kategori` ke samping.", "Show the sum of `Omzet` by `Bulan` down and by `Kategori` across."], { rows: "Bulan", cols: "Kategori", vals: "Omzet", calc: "sum" }),
        ]),
      ]],
      [["Menghitung dengan cara lain", "Other calculations"], [
        read("ganti-hitungan", 5, ["Rata-rata, banyak data, dan persen", "Average, count, and percent"], [
          p("Klik kanan angka di Pivot, pilih `Summarize Values By` untuk mengganti hitungan. `Show Values As` mengubahnya menjadi persen.", "Right click a number in the Pivot and choose `Summarize Values By` to change the calculation. `Show Values As` turns it into a percent."),
          lab("pivot", sales, ["Tampilkan rata-rata `Omzet` tiap `Sales`.", "Show the average `Omzet` of every `Sales`."], { rows: "Sales", vals: "Omzet", calc: "average" }),
          lab("pivot", sales, ["Tampilkan bagian `Omzet` tiap `Kategori` sebagai persen dari total.", "Show each `Kategori`'s share of `Omzet` as a percent of the total."], { rows: "Kategori", vals: "Omzet", calc: "sum", show: "pct" }),
        ]),
        read("slicer", 5, ["Slicer, tombol filter yang enak ditekan", "Slicers, filters you enjoy pressing"], [
          p("Slicer adalah filter berbentuk tombol. Buka `PivotTable Analyze`, lalu `Insert Slicer`.", "A slicer is a filter made of buttons. Open `PivotTable Analyze`, then `Insert Slicer`."),
          lab("pivot", sales, ["Tampilkan jumlah `Omzet` per `Sales`, lalu pakai slicer `Kota` untuk memilih `Kudus`.", "Show the sum of `Omzet` by `Sales`, then use a `Kota` slicer to pick `Kudus`."], { rows: "Sales", vals: "Omzet", calc: "sum", slicer: "Kota", pick: "Kudus" }),
          tip("Satu slicer bisa mengatur beberapa Pivot. Klik kanan slicer, lalu pilih `Report Connections`.", "One slicer can drive several Pivots. Right click it, then choose `Report Connections`."),
        ]),
        drill("persen", 6, ["Persen dari total dengan rumus", "Percent of total with formulas"], "persen-dari-total"),
      ]],
      [["Tingkat mahir", "Advanced"], [
        read("segarkan-pivot", 5, ["Refresh, kelompok tanggal, dan tabel sumber", "Refresh, date groups, and the source table"], [
          h("Pivot tidak berubah sendiri", "A Pivot does not update itself"),
          p("Setelah data sumber berubah, tekan `Alt + F5`. Ubah dulu sumbernya menjadi tabel dengan `Ctrl + T`, supaya baris baru ikut terbaca.", "After the source changes, press `Alt + F5`. Turn the source into a table with `Ctrl + T` first, so new rows are included."),
          h("Kelompokkan tanggal", "Group dates"),
          p("Klik kanan sebuah tanggal di Pivot, pilih `Group`, lalu tandai bulan, triwulan, atau tahun.", "Right click a date in the Pivot, choose `Group`, then tick months, quarters, or years."),
          h("Kolom hitungan", "Calculated fields"),
          p("`Calculated Field` menambah hitungan baru di dalam Pivot, misalnya laba dari omzet dikurangi biaya.", "A `Calculated Field` adds a new calculation inside the Pivot, such as profit from sales minus costs."),
        ]),
        drill("pivot-rumus", 8, ["Pivot buatan sendiri dengan SUMIFS", "Your own Pivot with SUMIFS"], "pivot-dari-rumus"),
        quiz("kuis-pivot", ["Kuis: Pivot Table", "Quiz: Pivot Tables"], [
          ask(["Data sumber sudah diubah, tetapi Pivot masih menampilkan angka lama. Apa yang dilakukan?", "The source changed, yet the Pivot shows old numbers. What now?"], [["Buat Pivot baru", "Make a new Pivot"], ["Tekan Refresh", "Press Refresh"], ["Hapus slicer", "Delete the slicer"]], 1, ["Pivot menyimpan salinan data dan perlu disegarkan.", "A Pivot keeps a copy of the data and needs a refresh."]),
          ask(["Kamu ingin nama bulan berjajar ke samping. Taruh di mana?", "You want the months side by side. Where do they go?"], [["Baris", "Rows"], ["Kolom", "Columns"], ["Nilai", "Values"]], 1, ["Kotak Kolom menyusun isinya ke samping.", "The Columns box spreads items across."]),
          ask(["Kapan rumus `SUMIFS` lebih cocok daripada Pivot?", "When does `SUMIFS` beat a Pivot?"], [["Saat hasil harus berubah tanpa Refresh", "When the result must update without a refresh"], ["Saat datanya sangat banyak", "When there is a lot of data"], ["Saat ingin memakai slicer", "When you want a slicer"]], 0, ["Rumus dihitung ulang setiap kali datanya berubah.", "Formulas recalculate whenever the data changes."]),
        ]),
      ]],
    ]),

  course("grafik", "amber", "Insert > Chart", ["Grafik dan Visualisasi", "Charts and Visualisation"],
    ["Pilih grafik yang tepat supaya angkanya langsung dipahami.", "Pick the right chart so the numbers speak at once."],
    [["Memilih jenis grafik", "Choose a chart type"], ["Membuat grafik yang jujur", "Make honest charts"], ["Memberi judul yang menjelaskan", "Write titles that explain"]],
    [
      [["Memilih grafik", "Choosing a chart"], [
        read("kolom-dan-garis", 5, ["Kolom untuk membandingkan, garis untuk waktu", "Columns compare, lines show time"], [
          p("Tanya dulu apa yang ingin ditunjukkan. Perbandingan memakai kolom, perubahan dari waktu ke waktu memakai garis.", "First ask what you want to show. Use columns to compare and lines for change over time."),
          lab("chart", months, ["Tunjukkan perjalanan `Omzet` dari bulan ke bulan dengan grafik garis.", "Show how `Omzet` moves month by month with a line chart."], { type: "line", label: "Bulan", value: "Omzet" }),
          lab("chart", months, ["Bandingkan `Pengunjung` tiap `Bulan` dengan grafik kolom.", "Compare `Pengunjung` for each `Bulan` with a column chart."], { type: "column", label: "Bulan", value: "Pengunjung" }),
          tip("Tekan `Alt + F1` untuk membuat grafik dari data yang dipilih.", "Press `Alt + F1` to chart the selected data."),
        ]),
        read("batang-dan-lingkaran", 5, ["Batang untuk nama panjang, lingkaran untuk bagian", "Bars for long names, pies for shares"], [
          p("Grafik batang memberi ruang untuk nama yang panjang. Grafik lingkaran hanya enak dibaca bila bagiannya sedikit.", "Bar charts leave room for long names. Pie charts only read well with a few slices."),
          lab("chart", channels, ["Tunjukkan bagian `Pesanan` tiap `Kanal` dengan grafik lingkaran.", "Show each `Kanal`'s share of `Pesanan` with a pie chart."], { type: "pie", label: "Kanal", value: "Pesanan" }),
          lab("chart", channels, ["Sekarang bandingkan `Pesanan` tiap `Kanal` dengan grafik batang.", "Now compare the `Pesanan` of each `Kanal` with a bar chart."], { type: "bar", label: "Kanal", value: "Pesanan" }),
        ]),
      ]],
      [["Grafik yang jujur", "Honest charts"], [
        read("sumbu-dan-judul", 5, ["Sumbu, judul, dan warna", "Axis, title, and colour"], [
          p("Grafik kolom harus mulai dari nol. Sumbu yang dipotong membuat selisih kecil terlihat besar.", "Column charts must start at zero. A cut axis makes small gaps look huge."),
          p("Tulis judul berupa kesimpulan. `Omzet naik 59% sejak Januari` lebih berguna daripada `Grafik omzet`.", "Write the finding as the title. `Sales up 59% since January` says more than `Sales chart`."),
          sheet(table("Bulan|Omzet\nJan|320\nJun|510\nNaik|=(B3-B2)/B2"), "B4", ["Angka di judul berasal dari hitungan ini. Coba ubah omzet Juni.", "The number in the title comes from this. Try changing the June sales."], { B4: "pct" }),
          tip("Pakai satu warna, lalu beri warna lain hanya pada bagian yang ingin kamu tunjukkan.", "Use one colour, then give another only to the part you want to show."),
        ]),
        quiz("kuis-grafik", ["Kuis: grafik yang mana?", "Quiz: which chart?"], [
          ask(["Suhu harian selama tiga bulan.", "Daily temperature over three months."], [["Lingkaran", "Pie"], ["Garis", "Line"], ["Batang", "Bar"]], 1, ["Garis menunjukkan perubahan menurut waktu.", "A line shows change over time."]),
          ask(["Penjualan dua belas toko dengan nama panjang.", "Sales of twelve shops with long names."], [["Batang", "Bar"], ["Lingkaran", "Pie"], ["Garis", "Line"]], 0, ["Batang memberi ruang untuk nama dan mudah dibandingkan.", "Bars leave room for names and compare easily."]),
          ask(["Kenapa sumbu grafik kolom dimulai dari nol?", "Why does a column chart start at zero?"], [["Supaya lebih rapi", "It looks tidier"], ["Supaya tinggi kolom sebanding dengan angkanya", "So the height matches the number"], ["Supaya hemat tinta", "To save ink"]], 1, ["Mata membaca tinggi kolom sebagai besarnya angka.", "The eye reads the height as the size of the number."]),
        ]),
      ]],
    ]),

  course("dashboard-interaktif", "forest", "PivotChart + Slicer", ["Dashboard Interaktif", "Interactive Dashboards"],
    ["Satu halaman yang menjawab pertanyaan atasanmu sebelum ditanyakan.", "One page that answers your manager before they ask."],
    [["Menghubungkan Pivot, grafik, dan slicer", "Connect Pivots, charts, and slicers"], ["Menyusun kartu angka", "Build number cards"], ["Menyelesaikan dashboard utuh", "Finish a full dashboard"]],
    [
      [["Rancang dulu", "Plan first"], [
        read("pertanyaan-dulu", 4, ["Mulai dari pertanyaan", "Start from the question"], [
          p("Dashboard yang baik menjawab tiga sampai lima pertanyaan. Tulis pertanyaannya dulu, baru pilih grafiknya.", "A good dashboard answers three to five questions. Write the questions first, then choose the charts."),
          p("Susun dari atas. Angka penting di baris pertama, grafik utama di tengah, rincian di bawah.", "Build from the top. Key numbers first, the main chart in the middle, details below."),
          tip("Pisahkan tiga sheet: data, hitungan, dan dashboard.", "Keep three sheets: data, calculations, and dashboard."),
        ]),
        read("pivotchart", 6, ["PivotChart, grafik yang ikut bergerak", "PivotCharts that move along"], [
          p("PivotChart membaca Pivot Table. Saat slicer ditekan, tabel dan grafiknya berubah bersama.", "A PivotChart reads a Pivot Table. Press the slicer and both change together."),
          lab("pivot", sales, ["Buat grafik kolom untuk jumlah `Omzet` per `Bulan`.", "Make a column chart of the sum of `Omzet` by `Bulan`."], { rows: "Bulan", vals: "Omzet", calc: "sum", chart: "column" }),
        ]),
      ]],
      [["Rangkai dashboard", "Put it together"], [
        read("slicer-dan-grafik", 6, ["Slicer yang menggerakkan semuanya", "A slicer that moves everything"], [
          p("Tambahkan slicer, lalu tekan pilihannya satu per satu. Lihat apa yang berubah.", "Add a slicer, then press its choices one by one. Watch what changes."),
          lab("pivot", sales, ["Tampilkan `Omzet` per `Bulan` sebagai grafik garis, dengan slicer `Kategori` pada pilihan `Makanan`.", "Show `Omzet` by `Bulan` as a line chart, with a `Kategori` slicer set to `Makanan`."], { rows: "Bulan", vals: "Omzet", calc: "sum", chart: "line", slicer: "Kategori", pick: "Makanan" }),
        ]),
        drill("kartu-angka", 12, ["Kartu angka di baris atas", "Number cards on the top row"], "kartu-dashboard"),
      ]],
      [["Proyek akhir", "Final project"], [
        read("proyek-dashboard", 12, ["Proyek: dashboard penjualan utuh", "Project: a full sales dashboard"], [
          p("Tiga papan di bawah adalah satu dashboard. Selesaikan semuanya, lalu ulangi di Excel dengan datamu sendiri.", "The three boards below make one dashboard. Solve them all, then repeat it in Excel with your own data."),
          h("1. Siapa penyumbang terbesar?", "1. Who contributes most?"),
          lab("pivot", sales, ["Tampilkan bagian `Omzet` tiap `Kota` sebagai persen, dengan grafik lingkaran.", "Show each `Kota`'s share of `Omzet` as a percent, with a pie chart."], { rows: "Kota", vals: "Omzet", calc: "sum", show: "pct", chart: "pie" }),
          h("2. Bagaimana tiap kategori bergerak?", "2. How does each category move?"),
          lab("pivot", sales, ["Tampilkan `Omzet` per `Bulan` untuk tiap `Kategori` sebagai grafik kolom.", "Show `Omzet` by `Bulan` for each `Kategori` as a column chart."], { rows: "Bulan", cols: "Kategori", vals: "Omzet", calc: "sum", chart: "column" }),
          h("3. Mana yang perlu perhatian?", "3. What needs attention?"),
          lab("format", sales, ["Warnai merah satu baris penuh untuk `Omzet` di bawah 140.", "Colour the whole row red where `Omzet` is below 140."], { field: "Omzet", rule: "lt", a: "140", color: "red", whole: "row" }),
        ]),
        quiz("kuis-dashboard", ["Kuis: dashboard", "Quiz: dashboards"], [
          ask(["Apa yang ditaruh paling atas?", "What goes at the very top?"], [["Tabel rincian", "The detail table"], ["Angka penting", "The key numbers"], ["Catatan kaki", "The footnotes"]], 1, ["Pembaca melihat bagian atas lebih dulu.", "Readers look at the top first."]),
          ask(["Slicer hanya mengubah satu dari dua grafik. Apa yang kurang?", "The slicer changes only one of two charts. What is missing?"], [["Report Connections", "Report Connections"], ["Freeze Panes", "Freeze Panes"], ["Flash Fill", "Flash Fill"]], 0, ["Hubungkan slicer ke Pivot kedua lewat Report Connections.", "Connect the slicer to the second Pivot through Report Connections."]),
        ]),
      ]],
    ]),

  course("jurus-keyboard", "forest", "Alt + =", ["Jurus Keyboard", "Keyboard Moves"],
    ["Hafalkan tombol pintas dengan menekannya, bukan membacanya.", "Learn shortcuts by pressing them, not by reading them."],
    [["Bergerak cepat di lembar besar", "Move fast in large sheets"], ["Menulis rumus tanpa mouse", "Write formulas without a mouse"], ["Memakai jurus Alt", "Use the Alt moves"]],
    [
      [["Gerak dasar", "Basic moves"], [
        read("pindah-cepat", 4, ["Pindah cepat", "Move fast"], [p("`Ctrl` dan panah melompat ke ujung data. Tambahkan `Shift` untuk memilih sambil melompat.", "`Ctrl` with an arrow jumps to the edge of the data. Add `Shift` to select on the way."), keys("move")]),
        read("memilih-data", 4, ["Memilih data", "Selecting data"], [p("Memilih dengan mouse di tabel panjang itu lambat. Dua atau tiga tombol sudah cukup.", "Selecting a long table with the mouse is slow. Two or three keys are enough."), keys("select")]),
      ]],
      [["Menulis dan merapikan", "Write and tidy"], [
        read("jurus-rumus", 5, ["Jurus menulis rumus", "Formula moves"], [p("`Alt` dan `=` menulis `SUM` untukmu. `F4` mengunci alamat saat kursor berada di alamat itu.", "`Alt` and `=` write `SUM` for you. `F4` locks an address while the cursor is on it."), keys("formula")]),
        read("jurus-isi", 5, ["Mengisi dan mengubah", "Fill and edit"], [p("Pilih banyak sel, ketik isinya, lalu tekan `Ctrl + Enter`. Semuanya terisi sekaligus.", "Select many cells, type, then press `Ctrl + Enter`. All of them fill at once."), keys("edit")]),
        read("jurus-format", 4, ["Merapikan angka", "Formatting numbers"], [p("`Ctrl + 1` membuka semua pilihan format. Sisanya adalah jalan pintas untuk format yang paling sering dipakai.", "`Ctrl + 1` opens every format option. The rest are short cuts to the most common formats."), keys("format")]),
      ]],
      [["Tingkat ninja", "Ninja level"], [
        read("jurus-data", 5, ["Tabel, filter, Pivot, dan grafik", "Tables, filters, Pivots, and charts"], [p("Fitur besar juga punya tombol. Ini yang paling menghemat waktu saat membuat laporan.", "Big features have keys too. These save the most time when you build reports."), keys("data")]),
        read("jurus-alt", 6, ["Jurus Alt untuk semua menu", "Alt moves for every menu"], [
          p("Tekan `Alt` sekali, lalu lepaskan. Huruf kecil muncul di atas setiap menu. Tekan hurufnya satu per satu.", "Press `Alt` once and let go. Small letters appear on every menu. Press them one by one."),
          keys("ribbon"),
          tip("Kamu tidak perlu menghafal semuanya. Pilih tiga yang paling sering kamu pakai minggu ini.", "You need not learn them all. Pick the three you use most this week."),
        ]),
        quiz("kuis-tombol", ["Kuis: tombol yang mana?", "Quiz: which keys?"], [
          ask(["Menjumlah angka di atas sel.", "Add the numbers above a cell."], [["Alt + =", "Alt + ="], ["Ctrl + =", "Ctrl + ="], ["Shift + =", "Shift + ="]], 0, ["`Alt + =` menulis rumus `SUM` otomatis.", "`Alt + =` writes the `SUM` formula."]),
          ask(["Memasang filter.", "Turn on the filter."], [["Ctrl + F", "Ctrl + F"], ["Ctrl + Shift + L", "Ctrl + Shift + L"], ["Alt + F5", "Alt + F5"]], 1, ["`Ctrl + F` untuk mencari, `Alt + F5` untuk menyegarkan Pivot.", "`Ctrl + F` finds, `Alt + F5` refreshes a Pivot."]),
          ask(["Apa beda `Alt, H, L` dengan `Alt + H + L`?", "How does `Alt, H, L` differ from `Alt + H + L`?"], [["Tidak ada bedanya", "There is no difference"], ["Tombolnya ditekan bergantian", "The keys are pressed one after another"], ["Hanya untuk Mac", "It is for Mac only"]], 1, ["Jurus Alt ditekan satu per satu.", "Alt moves are pressed one by one."]),
        ]),
      ]],
    ]),

  course("excel-expert", "red", "=LET(x,A2,x*2)", ["Excel Expert", "Excel Expert"],
    ["Rumus tingkat lanjut, array dinamis, Power Query, dan makro.", "Advanced formulas, dynamic arrays, Power Query, and macros."],
    [["Memakai SWITCH, MAXIFS, dan PMT", "Use SWITCH, MAXIFS, and PMT"], ["Menghitung tanggal dan masa kerja", "Work with dates and service years"], ["Memilih alat untuk data besar", "Choose the tool for large data"]],
    [
      [["Rumus yang lebih ringkas", "Leaner formulas"], [
        read("ganti-if-bertumpuk", 5, ["Berhenti menumpuk IF", "Stop stacking IF"], [
          p("`SWITCH` mencocokkan satu nilai dengan banyak jawaban. `CHOOSE` mengambil jawaban menurut nomor urut.", "`SWITCH` matches one value against many answers. `CHOOSE` picks an answer by position."),
          sheet(table('Kode|SWITCH|CHOOSE\n1|=SWITCH(A2,1,"Rendah",2,"Sedang",3,"Tinggi","Cek")|=CHOOSE(A2,"Rendah","Sedang","Tinggi")\n3|=SWITCH(A3,1,"Rendah",2,"Sedang",3,"Tinggi","Cek")|=CHOOSE(A3,"Rendah","Sedang","Tinggi")'), "B2", ["Ganti kode di `A2`. Isi 9 untuk melihat bedanya.", "Change the code in `A2`. Type 9 to see the difference."]),
        ]),
        drill("kode-status", 5, ["Kode menjadi status", "Codes into statuses"], "switch-status"),
        drill("ekstrem-merek", 6, ["Termahal dan termurah per merek", "Highest and lowest by brand"], "harga-ekstrem"),
      ]],
      [["Tanggal dan uang", "Dates and money"], [
        drill("nama-hari", 6, ["Hari apa itu?", "Which day is it?"], "nama-hari"),
        drill("akhir-bulan", 6, ["Tagihan di akhir bulan", "Bills at the end of the month"], "akhir-bulan"),
        drill("masa-kerja", 8, ["Masa kerja tim", "Years of service"], "masa-kerja-penuh"),
        drill("cicilan", 8, ["Cicilan kredit", "Loan payments"], "cicilan-motor"),
      ]],
      [["Alat tingkat expert", "Expert tools"], [
        read("array-dinamis", 6, ["Array dinamis: satu rumus, banyak sel", "Dynamic arrays: one formula, many cells"], [
          p("Di Excel 365 dan Excel 2021, satu rumus bisa mengisi banyak sel. Hasilnya tumpah ke sel di sekitarnya.", "In Excel 365 and Excel 2021, one formula can fill many cells. The result spills into its neighbours."),
          p("`=UNIQUE(A2:A100)` membuat daftar tanpa kembar. `=SORT(A2:C100,3,-1)` mengurutkan dari yang terbesar menurut kolom ketiga.", "`=UNIQUE(A2:A100)` lists items without repeats. `=SORT(A2:C100,3,-1)` sorts by the third column, largest first."),
          p("`=FILTER(A2:C100,B2:B100=\"Solo\",\"Tidak ada\")` hanya mengambil baris Solo.", "`=FILTER(A2:C100,B2:B100=\"Solo\",\"None\")` takes only the Solo rows."),
          tip("Error `#SPILL!` berarti ada sel terisi yang menghalangi hasil.", "The `#SPILL!` error means a filled cell blocks the result."),
          h("Memberi nama dengan LET", "Naming things with LET"),
          p("`=LET(total,SUM(B2:B9),IF(total>100,total*0.9,total))` menghitung total sekali, lalu memakainya berkali-kali.", "`=LET(total,SUM(B2:B9),IF(total>100,total*0.9,total))` works out the total once and reuses it."),
        ]),
        read("power-query", 6, ["Power Query: rapikan sekali, pakai selamanya", "Power Query: clean once, reuse forever"], [
          p("Power Query mencatat setiap langkah pembersihan. Bulan depan kamu cukup menekan Refresh.", "Power Query records every cleaning step. Next month you only press Refresh."),
          p("Buka `Data`, lalu `Get Data`. Pilih berkas atau satu folder penuh berisi laporan bulanan.", "Open `Data`, then `Get Data`. Choose a file or a whole folder of monthly reports."),
          p("Langkah yang sering dipakai adalah menghapus baris kosong, memecah kolom, mengubah jenis data, dan `Unpivot Columns`.", "Common steps are removing blank rows, splitting columns, changing data types, and `Unpivot Columns`."),
          tip("Pakai Power Query saat langkah yang sama kamu ulang setiap minggu atau setiap bulan.", "Use Power Query when you repeat the same steps every week or month."),
        ]),
        read("membaca-makro", 6, ["Makro: baca dulu sebelum menjalankan", "Macros: read before you run"], [
          p("Makro adalah catatan langkah dalam bahasa VBA. Mulai dengan `Record Macro` di menu `View` atau `Developer`.", "A macro is a list of steps in the VBA language. Start with `Record Macro` under `View` or `Developer`."),
          p("Simpan berkasnya sebagai `.xlsm`. Berkas `.xlsx` biasa membuang makronya.", "Save the file as `.xlsm`. A plain `.xlsx` drops the macro."),
          tip("Jangan aktifkan makro dari berkas yang pengirimnya tidak kamu kenal. Makro bisa menjalankan perintah di komputermu.", "Never enable macros from someone you do not know. A macro can run commands on your computer."),
        ]),
        quiz("kuis-expert", ["Kuis: pilih alatnya", "Quiz: choose the tool"], [
          ask(["Setiap bulan kamu menggabungkan 12 berkas dengan bentuk yang sama.", "Every month you combine 12 files with the same layout."], [["Power Query", "Power Query"], ["Conditional formatting", "Conditional formatting"], ["Flash Fill", "Flash Fill"]], 0, ["Power Query mengulang langkah yang sama dengan satu Refresh.", "Power Query repeats the steps with one refresh."]),
          ask(["Kenapa `#SPILL!` muncul?", "Why does `#SPILL!` appear?"], [["Ada sel terisi di area hasil", "A filled cell is in the way"], ["Datanya terlalu sedikit", "There is too little data"], ["Fungsinya salah ketik", "The function is misspelled"]], 0, ["Kosongkan sel yang menghalangi hasilnya.", "Clear the cell that blocks the result."]),
          ask(["Kamu butuh harga tertinggi untuk satu merek saja.", "You need the highest price of one brand only."], [["MAX", "MAX"], ["MAXIFS", "MAXIFS"], ["LARGE", "LARGE"]], 1, ["`MAXIFS` membaca syarat sebelum mencari yang terbesar.", "`MAXIFS` checks conditions before finding the largest."]),
        ]),
      ]],
    ]),
];
