import type { Locale } from "@/content/types";

/** Texts for the owner's CMS. */
const id = {
  nav: { home: "Ringkasan", orders: "Pesanan", courses: "Kursus", cases: "Studi kasus", exercises: "Bank soal", learners: "Peserta", settings: "Pengaturan", back: "Kembali ke aplikasi" },
  status: { DRAFT: "Draf", PUBLISHED: "Tayang", DELETED: "Dihapus" } as Record<string, string>,
  home: {
    learners: "Peserta", paid: "Akses penuh", active: "Aktif 7 hari", income: "Pemasukan", waiting: "{n} pesanan menunggu", none: "Tidak ada pesanan menunggu", open: "Buka pesanan",
    setup: "Persiapan situs", ready: "Siap", todo: "Belum", steps: { whatsapp: "Nomor WhatsApp", instructions: "Cara pembayaran", google: "Masuk dengan Google", mail: "Pengiriman email", product: "Produk Berlanggan", hook: "Rahasia webhook Berlanggan", link: "Tautan pembayaran" }, env: "Diatur di server",
  },
  list: { newCourse: "Kursus baru", newCase: "Studi kasus baru", newExercise: "Soal baru", title: "Judul", create: "Buat", drag: "Geser untuk memindahkan", up: "Naikkan", down: "Turunkan", edit: "Ubah", lessons: "{n} pelajaran", stages: "{n} tahap", empty: "Belum ada isi. Buat yang pertama.", search: "Cari judul", used: "Dipakai di {name}" },
  editor: {
    badge: "Lencana ninja", badgeHint: "Peserta mendapatkannya setelah menamatkan semua pelajaran.", tier: "Tingkatan", charm: "Lambang", badgeName: "Nama lencana", tiers: { genin: "Genin", chunin: "Chunin", jonin: "Jonin", sensei: "Sensei" }, charms: { kunai: "Kunai", shuriken: "Shuriken", scroll: "Gulungan", katana: "Katana", fan: "Kipas", mask: "Topeng", moon: "Bulan", torii: "Torii", kasa: "Topi jerami", sai: "Sai" },
    back: "Kembali", preview: "Lihat hasil", saveDraft: "Simpan draf", publish: "Terbitkan", save: "Simpan", hide: "Sembunyikan", remove: "Hapus", removeAsk: "Hapus {name}?", removeBody: "Peserta tidak bisa membukanya lagi.", removePart: "Bagian ini baru hilang setelah kamu menekan Simpan.", saved: "Tersimpan", saving: "Menyimpan", dirty: "Belum disimpan", leave: "Tinggalkan halaman ini?", leaveBody: "Perubahan yang belum disimpan akan hilang.", removed: "{name} dihapus", live: "{name} sekarang tayang", hidden: "{name} disembunyikan", failed: "Gagal menyimpan. Periksa koneksi lalu coba lagi.",
    language: "Bahasa yang diisi", languageHint: "Bahasa Inggris boleh kosong. Teks Indonesia akan dipakai.", info: "Informasi", title: "Judul", summary: "Ringkasan satu kalimat", color: "Warna sampul", cover: "Rumus di sampul", outcomes: "Yang akan dikuasai", addOutcome: "Tambah poin",
    contents: "Isi", group: "Bagian", addGroup: "Tambah bagian", groupTitle: "Nama bagian", free: "Gratis", lessonTitle: "Judul pelajaran", minutes: "Menit", addLesson: "Tambah ke bagian ini", noLessons: "Bagian ini masih kosong.",
    types: { read: "Bacaan", video: "Video", practice: "Latihan", quiz: "Kuis" },
    blocks: { p: "Teks", h: "Judul", tip: "Tips", sheet: "Tabel", video: "Video" }, caption: "Keterangan tabel", youtube: "Tautan YouTube", youtubeBad: "Tautan belum dikenali. Tempel alamat video dari YouTube.", videoTitle: "Judul video",
    exercise: "Pilih soal", noExercise: "Belum dipilih", question: "Pertanyaan", option: "Pilihan {n}", right: "Jawaban benar", why: "Penjelasan", addQuestion: "Tambah pertanyaan", addOption: "Tambah pilihan", code: "Apit rumus dengan tanda ` supaya tampil sebagai kode.",
  },
  eg: {
    badge: "Contoh: Penakluk Laporan",
    title: "Contoh: Excel untuk Admin Toko", exercise: "Contoh: Hitung total belanja", case: "Contoh: Laporan kafe bulan Mei", summary: "Contoh: Rekap penjualan harian dengan SUM dan IF.", outcome: "Contoh: Membuat laporan stok otomatis", group: "Contoh: Rumus dasar", lesson: "Contoh: Mengenal SUM",
    p: "Contoh: Fungsi `SUM` menjumlahkan semua angka dalam rentang.", h: "Contoh: Cara kerja SUM", tip: "Contoh: Tekan `F4` untuk mengunci alamat.", caption: "Contoh: Sel `B6` berisi total penjualan.", video: "Contoh: SUM dalam 5 menit", minutes: "Contoh: 5", cover: "Contoh: =SUM(A1:A9)", youtube: "Contoh: https://youtu.be/kode-video",
    question: "Contoh: Rumus mana yang menjumlahkan B2 sampai B5?", option: "Contoh: =SUM(B2:B5)", why: "Contoh: Titik dua berarti dari sel awal sampai sel akhir.",
    story: "Contoh: Toko Bu Rina mencatat penjualan empat produk hari ini.", task: "Contoh: Isi `B6` dengan total penjualan.", hint: "Contoh: Pakai `SUM` dari `B2` sampai `B5`.",
    price: "Contoh: 99000", before: "Contoh: 299000", whatsapp: "Contoh: 6281234567890", instructions: "Contoh: Transfer ke Bank ABC nomor 123456 atas nama Toko Kamu, lalu kirim buktinya.", privacy: "# Contoh judul\nTulis data apa saja yang disimpan.", terms: "# Contoh judul\nTulis aturan pemakaian situs.",
    promoTitle: "Contoh: Kelas langsung hari Sabtu", promoText: "Contoh: Belajar PivotTable bersama, 30 kursi.", promoButton: "Contoh: Daftar sekarang", promoLink: "Contoh: /pricing atau https://alamat.com",
    slug: "Contoh: excelhack-academy", payLink: "Contoh: https://toko.com/bayar/excelhack", moment: "Contoh: Ulang tahun ExcelHack",
  },
  ex: {
    story: "Cerita singkat", task: "Yang harus dikerjakan", level: "Tingkat", topic: "Topik", free: "Bisa dibuka gratis", tabs: { table: "1. Tabel soal", key: "2. Kunci jawaban", vary: "3. Data uji" },
    tableHint: "Ketik data yang dilihat peserta. Sel untuk jawaban dibiarkan kosong.", keyHint: "Tulis rumus yang benar di sel jawaban. Sel ini otomatis menjadi sel yang dinilai.", varyHint: "Boleh dilewati. Angka diubah otomatis saat menilai. Ubah beberapa sel di sini bila soalnya berisi teks.", varyReset: "Pakai pengubah otomatis",
    format: "Format sel terpilih", formats: { none: "Biasa", idr: "Rupiah", num: "Angka", pct: "Persen", date: "Tanggal" }, requires: "Fungsi wajib", hints: "Petunjuk", addHint: "Tambah petunjuk", check: "Pemeriksaan soal", good: "Soal siap diterbitkan",
    problems: { "no-target": "Isi kunci jawaban minimal satu sel.", overlap: "Sel {cells} terisi di tabel soal dan kunci jawaban.", error: "Kunci jawaban di {cells} menghasilkan error.", "not-formula": "Kunci jawaban di {cells} harus berupa rumus yang membaca sel lain.", requires: "Kunci jawaban belum memakai {cells}.", guessable: "Hasilnya tetap sama saat data diubah, jadi jawabannya bisa diketik manual. Ubah beberapa sel di tab Data uji." } as Record<string, string>,
  },
  errors: { title: "Judul wajib diisi.", shape: "Ada isian yang tidak sesuai. Periksa lagi: {where}", empty: "Isi minimal satu pelajaran sebelum terbit.", lesson: "Pelajaran {where} belum lengkap.", exercise: "Soal di pelajaran {where} belum tayang.", used: "Soal ini masih dipakai di {where}.", unfair: "Soal belum lolos pemeriksaan.", text: "Cerita dan tugas wajib diisi.", hints: "Tulis minimal satu petunjuk.", gone: "Data ini sudah tidak ada." } as Record<string, string>,
  learners: { search: "Cari nama atau email", grant: "Buka akses", revoke: "Cabut akses", revokeAsk: "Cabut akses penuh {name}?", revokeBody: "Materi berbayar akan terkunci lagi. Kemajuannya tetap tersimpan.", granted: "Akses {name} dibuka", revoked: "Akses {name} dicabut", points: "Poin", joined: "Bergabung", showing: "{from} sampai {to} dari {total} peserta", none: "Tidak ada peserta yang cocok.",
    filter: "Filter peserta", status: "Status", statuses: { all: "Semua", paid: "Akses penuh", free: "Gratis", waiting: "Menunggu bayar", owner: "Pemilik" },
    activity: "Keaktifan", activities: { any: "Semua keaktifan", week: "Aktif 7 hari terakhir", idle: "Tidak aktif 30 hari", never: "Belum pernah aktif" }, never: "Belum pernah",
    sort: "Urutkan", columns: { name: "Nama", points: "Poin", active: "Terakhir aktif", joined: "Bergabung" }, reset: "Hapus filter",
    orders: { joined: { desc: "Terbaru bergabung", asc: "Terlama bergabung" }, active: { desc: "Baru saja aktif", asc: "Paling lama tidak aktif" }, points: { desc: "Poin tertinggi", asc: "Poin terendah" }, name: { asc: "Nama A ke Z", desc: "Nama Z ke A" } },
    pick: "Pilih {name}", pickPage: "Pilih semua di halaman ini", pickAll: "Pilih semua {n} peserta", unpick: "Batalkan pilihan", chosen: "{n} dipilih", bulk: "Aksi untuk peserta terpilih",
    grantMany: "Buka akses untuk {n} peserta?", grantBody: "Yang sudah punya akses penuh tidak berubah.", revokeMany: "Cabut akses {n} peserta?", grantedMany: "Akses {n} peserta dibuka", revokedMany: "Akses {n} peserta dicabut", unchanged: "Tidak ada yang berubah",
    pages: "Halaman", perPage: "Jumlah per halaman", sizeOf: "{n} per halaman", pageOf: "Halaman {n} dari {total}", prev: "Halaman sebelumnya", next: "Halaman berikutnya" },
  site: { price: "Harga", before: "Harga coret", beforeHint: "Isi 0 untuk menyembunyikan.", whatsapp: "Nomor WhatsApp", whatsappHint: "Bukti pembayaran dikirim ke nomor ini.", instructions: "Cara pembayaran", instructionsHint: "Tampil di halaman pesanan. Tulis bank, nomor rekening, dan nama pemilik.", payment: "Harga dan pembayaran", legal: "Halaman hukum", privacy: "Privasi", terms: "Ketentuan", legalHint: "Baris yang diawali # menjadi judul.", promos: "Promo di Beranda", promosHint: "Tampil sebagai kartu di Beranda peserta. Kosongkan bila tidak ada promo.", promo: "Promo {n}", promoTitle: "Judul promo", promoText: "Isi singkat", promoButton: "Tulisan tombol", promoLink: "Tautan tombol", promoColor: "Warna kartu", addPromo: "Tambah promo", bad: "Periksa lagi harga, nomor WhatsApp, dan isi promo. Tautan promo diawali / atau https://", badPay: "Isi nama produk Berlanggan atau tautan pembayaran yang diawali https://", badMoment: "Tanggal selesai harus sama atau setelah tanggal mulai." },
  pay: {
    provider: "Cara menerima pembayaran", providers: { manual: "Transfer manual", berlanggan: "Berlanggan", link: "Tautan lain" }, period: "Jenis harga", periods: { once: "Sekali bayar", monthly: "Bulanan", yearly: "Tahunan" },
    hints: { manual: "Peserta transfer, lalu kamu konfirmasi di menu Pesanan.", berlanggan: "Peserta membayar di berlanggan.web.id. Paket, harga, dan perpanjangan diatur di sana.", link: "Peserta membayar di halaman milik layanan lain, lalu kamu konfirmasi di menu Pesanan." },
    slug: "Nama produk", slugHint: "Bagian akhir alamat produkmu. Boleh tempel alamat lengkapnya.", test: "Cek produk", found: "{n} paket ditemukan", missing: "Produk tidak ditemukan atau belum punya paket.", link: "Tautan pembayaran",
    terms: "Teks Ketentuan bawaan menyebut bayar sekali. Sesuaikan di bagian Halaman hukum.", hook: "Alamat webhook", hookHint: "Tempel di dashboard Berlanggan, menu Produk, lalu Developer webhook.", copy: "Salin", copied: "Alamat tersalin", secret: "Rahasia webhook", sign: "Tanda tangan jawaban", on: "Terpasang", off: "Belum dipasang", env: "Rahasia dipasang di server, bukan di halaman ini.",
  },
  season: {
    title: "Suasana sidebar", hint: "Hiasan musiman di menu peserta.", mode: "Pengaturan suasana", modes: { off: "Mati", auto: "Ikuti kalender", pick: "Pilih satu" }, now: "Tampil hari ini", none: "Tampilan biasa", choose: "Pilih suasana", calendar: "Dari kalender", range: "{from} sampai {to}",
    own: "Momen sendiri", ownHint: "Didahulukan dari kalender.", add: "Tambah momen", item: "Momen {n}", look: "Suasana", name: "Ucapan", from: "Mulai", to: "Selesai",
  },
};
export type Cms = typeof id;

const en: Cms = {
  nav: { home: "Overview", orders: "Orders", courses: "Courses", cases: "Case studies", exercises: "Exercises", learners: "Learners", settings: "Settings", back: "Back to the app" },
  status: { DRAFT: "Draft", PUBLISHED: "Live", DELETED: "Deleted" },
  home: {
    learners: "Learners", paid: "Full access", active: "Active in 7 days", income: "Income", waiting: "{n} orders waiting", none: "No orders waiting", open: "Open orders",
    setup: "Site setup", ready: "Ready", todo: "To do", steps: { whatsapp: "WhatsApp number", instructions: "Payment instructions", google: "Sign in with Google", mail: "Email delivery", product: "Berlanggan product", hook: "Berlanggan webhook secret", link: "Payment link" }, env: "Set on the server",
  },
  list: { newCourse: "New course", newCase: "New case study", newExercise: "New exercise", title: "Title", create: "Create", drag: "Drag to move", up: "Move up", down: "Move down", edit: "Edit", lessons: "{n} lessons", stages: "{n} stages", empty: "Nothing here yet. Create the first one.", search: "Search titles", used: "Used in {name}" },
  editor: {
    badge: "Ninja badge", badgeHint: "Learners receive it after finishing every lesson.", tier: "Rank", charm: "Symbol", badgeName: "Badge name", tiers: { genin: "Genin", chunin: "Chunin", jonin: "Jonin", sensei: "Sensei" }, charms: { kunai: "Kunai", shuriken: "Shuriken", scroll: "Scroll", katana: "Katana", fan: "Fan", mask: "Mask", moon: "Moon", torii: "Torii", kasa: "Straw hat", sai: "Sai" },
    back: "Back", preview: "View result", saveDraft: "Save draft", publish: "Publish", save: "Save", hide: "Hide", remove: "Delete", removeAsk: "Delete {name}?", removeBody: "Learners will no longer be able to open it.", removePart: "This part only disappears after you press Save.", saved: "Saved", saving: "Saving", dirty: "Not saved yet", leave: "Leave this page?", leaveBody: "Changes you have not saved will be lost.", removed: "{name} was deleted", live: "{name} is live now", hidden: "{name} is hidden", failed: "Saving failed. Check your connection and try again.",
    language: "Language to fill in", languageHint: "English may stay empty. The Indonesian text is used instead.", info: "Details", title: "Title", summary: "One sentence summary", color: "Cover colour", cover: "Formula on the cover", outcomes: "What learners will master", addOutcome: "Add a point",
    contents: "Contents", group: "Part", addGroup: "Add a part", groupTitle: "Part name", free: "Free", lessonTitle: "Lesson title", minutes: "Minutes", addLesson: "Add to this part", noLessons: "This part is still empty.",
    types: { read: "Reading", video: "Video", practice: "Practice", quiz: "Quiz" },
    blocks: { p: "Text", h: "Heading", tip: "Tip", sheet: "Table", video: "Video" }, caption: "Table caption", youtube: "YouTube link", youtubeBad: "Link not recognised. Paste a video address from YouTube.", videoTitle: "Video title",
    exercise: "Choose an exercise", noExercise: "Not chosen yet", question: "Question", option: "Option {n}", right: "Correct answer", why: "Explanation", addQuestion: "Add a question", addOption: "Add an option", code: "Put ` around formulas to show them as code.",
  },
  eg: {
    badge: "Example: Report Tamer",
    title: "Example: Excel for Shop Admins", exercise: "Example: Add up the groceries", case: "Example: The cafe report for May", summary: "Example: Summarise daily sales with SUM and IF.", outcome: "Example: Build an automatic stock report", group: "Example: Basic formulas", lesson: "Example: Meet SUM",
    p: "Example: `SUM` adds every number in a range.", h: "Example: How SUM works", tip: "Example: Press `F4` to lock an address.", caption: "Example: Cell `B6` holds the total sales.", video: "Example: SUM in 5 minutes", minutes: "Example: 5", cover: "Example: =SUM(A1:A9)", youtube: "Example: https://youtu.be/video-code",
    question: "Example: Which formula adds B2 to B5?", option: "Example: =SUM(B2:B5)", why: "Example: A colon means from the first cell to the last.",
    story: "Example: Rina's shop recorded the sales of four products today.", task: "Example: Fill `B6` with the total sales.", hint: "Example: Use `SUM` from `B2` to `B5`.",
    price: "Example: 99000", before: "Example: 299000", whatsapp: "Example: 6281234567890", instructions: "Example: Transfer to ABC Bank, account 123456, in the name of Your Shop, then send the proof.", privacy: "# Example heading\nDescribe which data you keep.", terms: "# Example heading\nDescribe the rules of the site.",
    promoTitle: "Example: Live class on Saturday", promoText: "Example: Learn PivotTable together, 30 seats.", promoButton: "Example: Sign up now", promoLink: "Example: /pricing or https://address.com",
    slug: "Example: excelhack-academy", payLink: "Example: https://shop.com/pay/excelhack", moment: "Example: ExcelHack anniversary",
  },
  ex: {
    story: "Short story", task: "What to do", level: "Level", topic: "Topic", free: "Open for free", tabs: { table: "1. Question table", key: "2. Answer key", vary: "3. Test data" },
    tableHint: "Type the data learners will see. Leave the answer cells empty.", keyHint: "Write the correct formulas in the answer cells. These cells are graded automatically.", varyHint: "You may skip this. Numbers change automatically during grading. Change some cells here when the exercise is about text.", varyReset: "Use automatic changes",
    format: "Format of selected cells", formats: { none: "Plain", idr: "Rupiah", num: "Number", pct: "Percent", date: "Date" }, requires: "Required functions", hints: "Hints", addHint: "Add a hint", check: "Exercise check", good: "Ready to publish",
    problems: { "no-target": "Fill in at least one answer cell.", overlap: "Cells {cells} are filled in both the question and the answer key.", error: "The answer key in {cells} returns an error.", "not-formula": "The answer key in {cells} must be a formula that reads other cells.", requires: "The answer key does not use {cells} yet.", guessable: "The result stays the same when the data changes, so the answer could be typed by hand. Change some cells in the Test data tab." },
  },
  errors: { title: "A title is required.", shape: "Some input is not valid. Check: {where}", empty: "Add at least one lesson before publishing.", lesson: "Lesson {where} is not complete.", exercise: "The exercise in lesson {where} is not live.", used: "This exercise is still used in {where}.", unfair: "The exercise did not pass the check.", text: "The story and the task are required.", hints: "Write at least one hint.", gone: "This item no longer exists." },
  learners: { search: "Search a name or email", grant: "Give access", revoke: "Remove access", revokeAsk: "Remove full access from {name}?", revokeBody: "Paid content will lock again. Progress is kept.", granted: "{name} now has access", revoked: "Access removed from {name}", points: "Points", joined: "Joined", showing: "{from} to {to} of {total} learners", none: "No learner matches.",
    filter: "Filter learners", status: "Status", statuses: { all: "All", paid: "Full access", free: "Free", waiting: "Awaiting payment", owner: "Owner" },
    activity: "Activity", activities: { any: "Any activity", week: "Active in the last 7 days", idle: "Inactive for 30 days", never: "Never active" }, never: "Never",
    sort: "Sort", columns: { name: "Name", points: "Points", active: "Last active", joined: "Joined" }, reset: "Clear filters",
    orders: { joined: { desc: "Newest first", asc: "Oldest first" }, active: { desc: "Recently active", asc: "Longest inactive" }, points: { desc: "Most points", asc: "Fewest points" }, name: { asc: "Name A to Z", desc: "Name Z to A" } },
    pick: "Select {name}", pickPage: "Select everyone on this page", pickAll: "Select all {n} learners", unpick: "Clear selection", chosen: "{n} selected", bulk: "Actions for selected learners",
    grantMany: "Give access to {n} learners?", grantBody: "People who already have full access stay the same.", revokeMany: "Remove access from {n} learners?", grantedMany: "{n} learners now have access", revokedMany: "Access removed from {n} learners", unchanged: "Nothing changed",
    pages: "Pages", perPage: "Learners per page", sizeOf: "{n} per page", pageOf: "Page {n} of {total}", prev: "Previous page", next: "Next page" },
  site: { price: "Price", before: "Crossed out price", beforeHint: "Enter 0 to hide it.", whatsapp: "WhatsApp number", whatsappHint: "Payment proofs are sent to this number.", instructions: "Payment instructions", instructionsHint: "Shown on the order page. Include the bank, account number, and account holder.", payment: "Price and payment", legal: "Legal pages", privacy: "Privacy", terms: "Terms", legalHint: "Lines starting with # become headings.", promos: "Promos on Home", promosHint: "Shown as cards on the learner's Home. Leave empty when there is no promo.", promo: "Promo {n}", promoTitle: "Promo title", promoText: "Short text", promoButton: "Button text", promoLink: "Button link", promoColor: "Card colour", addPromo: "Add a promo", bad: "Check the prices, the WhatsApp number, and the promos. A promo link starts with / or https://", badPay: "Enter the Berlanggan product name or a payment link that starts with https://", badMoment: "The end date must be on or after the start date." },
  pay: {
    provider: "How you get paid", providers: { manual: "Manual transfer", berlanggan: "Berlanggan", link: "Other link" }, period: "Price type", periods: { once: "One payment", monthly: "Monthly", yearly: "Yearly" },
    hints: { manual: "Learners transfer the money, then you confirm it under Orders.", berlanggan: "Learners pay on berlanggan.web.id. Plans, prices, and renewals are managed there.", link: "Learners pay on the page of another service, then you confirm it under Orders." },
    slug: "Product name", slugHint: "The last part of your product address. You may paste the full address.", test: "Check product", found: "{n} plans found", missing: "The product was not found or has no plans yet.", link: "Payment link",
    terms: "The default Terms mention a single payment. Update them under Legal pages.", hook: "Webhook address", hookHint: "Paste it in the Berlanggan dashboard under Products, then Developer webhook.", copy: "Copy", copied: "Address copied", secret: "Webhook secret", sign: "Signed answers", on: "In place", off: "Not set yet", env: "Secrets are set on the server, not on this page.",
  },
  season: {
    title: "Sidebar mood", hint: "Seasonal decoration in the learner's menu.", mode: "Mood setting", modes: { off: "Off", auto: "Follow the calendar", pick: "Pick one" }, now: "Showing today", none: "Regular look", choose: "Pick a mood", calendar: "From the calendar", range: "{from} to {to}",
    own: "Your own moments", ownHint: "These come before the calendar.", add: "Add a moment", item: "Moment {n}", look: "Mood", name: "Greeting", from: "Starts", to: "Ends",
  },
};
export const cms: Record<Locale, Cms> = { id, en };
