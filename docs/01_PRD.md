# PRD ExcelHack Academy LMS

Versi 1.0, 27 Desember 2026. Dokumen lain: [alur](02_FLOWS.md), [desain](03_DESIGN.md), [kuncian dan keputusan](04_LOCKS_AND_DECISIONS.md), [progres](PROGRESS.md).

## 1. Masalah

ExcelHack Academy hari ini adalah landing page plus halaman checkout. Setelah membayar, peserta menerima video, e-book, dan grup diskusi. Tiga hal belum ada:

1. **Tempat berlatih.** Peserta menonton, lalu membuka Excel sendiri tanpa tahu jawabannya benar atau salah.
2. **Alasan untuk kembali.** Tidak ada progres, poin, atau target harian.
3. **Bukti kemampuan.** Sertifikat tidak terhubung dengan hasil latihan.

Ngulik Data (referensi di `capture_ngulik_data_com/`) menutup ketiganya. Produk ini mengambil pola yang sama, khusus untuk Excel, dengan tampilan yang lebih sederhana.

## 2. Tujuan

Peserta bisa belajar Excel sendiri dari nol sampai menyelesaikan kasus kerja, langsung di browser, tanpa mentor yang menunggu dan tanpa memasang aplikasi.

| Ukuran | Target 90 hari setelah rilis |
| --- | --- |
| Pendaftar yang menyelesaikan 1 latihan di hari pertama | 60% |
| Pengguna yang kembali di hari ke-7 | 25% |
| Peserta yang menamatkan kursus pertama | 30% |
| Pengguna gratis yang membeli akses penuh | 5% |

Angka di atas adalah target awal, belum ada data pembanding.

## 3. Pengguna

| Peran | Kebutuhan |
| --- | --- |
| Tamu | Mencoba tanpa mendaftar, lalu memutuskan |
| Peserta gratis | Mulai dari modul pertama, melihat progres |
| Peserta akses penuh | Semua kursus, latihan, kasus kerja, sertifikat |
| Admin (pemilik) | Mengisi materi, mengatur harga, mengonfirmasi pembayaran, mengelola peserta |

## 4. Peta fitur dari referensi

| Fitur Ngulik Data | Di ExcelHack | Rilis |
| --- | --- | --- |
| Pilih jalur saat pertama masuk | Tiga pertanyaan tujuan, langsung diarahkan ke pelajaran | 1 |
| Kursus interaktif | Kursus, modul, pelajaran, kuis, latihan di dalam pelajaran | 1 |
| Latihan per fungsi | Latihan per fungsi dengan lembar kerja di browser | 1 |
| Tantangan | Kasus kerja yang menggabungkan beberapa fungsi | 1 |
| Ensiklopedia fungsi | Kamus rumus Excel dengan contoh yang bisa diubah | 1 |
| XP, level, streak | Poin, level, hari beruntun | 1 |
| Leaderboard | Peringkat bulan ini dan sepanjang masa | 1 |
| Lencana dan sertifikat | Lencana otomatis, sertifikat dengan halaman verifikasi | 1 |
| Statistik | Peta aktivitas, grafik mingguan, progres per topik | 1 |
| Harga | Gratis dan akses penuh sekali bayar | 1 |
| Studi kasus | Satu cerita, lima tahap berurutan | 1 |
| Kelola konten lewat CMS | Editor kursus, studi kasus, soal, harga, dan halaman hukum | 1 |
| Pembayaran otomatis | Payment gateway | 2 |
| Dataset | Berkas latihan untuk diunduh | 3 |
| Kelas live, blog | Jadwal, rekaman, artikel | 3 |
| Portofolio publik | Halaman karya peserta | 3 |
| SQL dan Python | Tidak dibuat, fokus pada Excel | Tidak ada |

## 5. Kebutuhan fungsional rilis 1

### 5.1 Landing page
- Hero berupa lembar kerja yang hidup. Pengunjung bisa mengubah angka dan rumus tanpa mendaftar.
- Isi: cara belajar, kursus, poin dan level, pengajar, harga, pertanyaan umum.
- Satu ajakan utama: mulai latihan pertama.

### 5.2 Akun
- Email dan kata sandi, minimal 10 karakter.
- Google SSO. Tombol muncul otomatis saat `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` diisi.
- Lupa kata sandi lewat email. Verifikasi email wajib saat SMTP dikonfigurasi.
- Nama tampilan dan keikutsertaan di peringkat bisa diatur.

### 5.3 Kursus
- Struktur: kursus, modul, pelajaran.
- Jenis pelajaran: bacaan dengan contoh hidup, kuis, latihan lembar kerja. Blok video tersedia untuk memindahkan 47 video yang sudah ada.
- Pelajaran terbuka berurutan. Posisi terakhir tersimpan.

### 5.4 Lembar kerja
- Ketik rumus, navigasi keyboard, pilih rentang, salin, tempel, isi ke bawah, urungkan.
- Klik sel saat menulis rumus untuk memasukkan alamatnya.
- Saran nama fungsi beserta susunannya.
- Pemisah argumen koma dan titik koma sama-sama diterima, karena Excel dengan regional Indonesia memakai titik koma.
- Di ponsel ada baris tombol simbol rumus supaya tidak bolak-balik ganti keyboard.

### 5.5 Penilaian
Jawaban dinilai di server dengan tiga pemeriksaan:
1. Hasil di sel target cocok.
2. Fungsi yang diwajibkan benar-benar dipakai.
3. Hasil tetap benar saat data sumber diubah diam-diam. Ini menolak jawaban yang diketik manual.

Umpan balik menyebut sel mana yang salah dan apa penyebabnya.

### 5.6 Poin, level, hari beruntun

| Aktivitas | Poin |
| --- | --- |
| Menyelesaikan bacaan | 5 |
| Lulus kuis | 10 |
| Latihan mudah, sedang, sulit | 10, 20, 30 |
| Kasus kerja | 50 |
| Aktivitas pertama setiap hari | 5 |
| Menamatkan kursus | 100 |

- Setiap petunjuk yang dibuka mengurangi 2 poin, dengan batas bawah separuh nilai.
- Membuka solusi sebelum berhasil membuat latihan bernilai 0 poin.
- Satu aktivitas hanya memberi poin satu kali.
- Level `n` membutuhkan total `50 × n × (n - 1)` poin. Level 2 mulai di 100, level 3 di 300, level 4 di 600.
- Hari dihitung dengan zona waktu Asia/Jakarta.

### 5.7 Lencana dan sertifikat
- Lencana diberikan otomatis dan progresnya terlihat sebelum didapat.
- Sertifikat kelulusan terbit saat semua pelajaran satu kursus selesai. Sertifikat kompetensi (Praktisi, Analis Data, Master) terbit saat semua syaratnya terpenuhi. Pemilik bisa mengubah syarat dan menambah yang baru.
- Tiap sertifikat punya nomor resmi (`EHA/2026/12/00042`), kode, QR ke halaman verifikasi publik, dan PDF A4. Pemilik bisa memperbaiki nama, mencabut, dan memulihkannya.
- Bagian Sertifikasi di Kemajuan menampilkan sertifikat yang dimiliki dan semua cara mendapatkan yang berikutnya.

### 5.7a Webinar dan komunitas

- Menu Konten memuat webinar: jadwal sesi, sharing session, dan video lepas yang tidak terkait kursus. Satu entri untuk satu sesi: terjadwal, berlangsung, lalu menjadi rekaman.
- Pemilik menambah video dengan menempel tautan YouTube. Judul dan thumbnail diambil dari YouTube, kategorinya bebas. Peserta melihat jumlah tontonan dan bisa menyukai video.
- Menu Komunitas memuat tautan grup dan saluran, peserta paling rajin minggu ini, dan sesi berikutnya.
- Setiap sesi, video, dan grup bisa dibuka untuk semua orang, yang sudah masuk, atau akses penuh.

### 5.8 Akses penuh
- Harga Rp99.000 sekali bayar, sama dengan penawaran yang sedang berjalan.
- Rilis 1: peserta membuat pesanan, membayar manual, admin mengonfirmasi, akses langsung terbuka.

### 5.9 Admin
- Ringkasan jumlah peserta, latihan selesai, pesanan menunggu.
- Buat, ubah, urutkan, terbitkan, sembunyikan, dan hapus kursus, studi kasus, dan soal.
- Atur harga, nomor WhatsApp, cara pembayaran, privasi, dan ketentuan.
- Cari dan tambah peserta, buka atau cabut akses penuh.
- Konfirmasi atau tolak pesanan. Setiap keputusan mencatat admin dan waktunya.

## 6. Kebutuhan nonfungsional

| Area | Ketentuan |
| --- | --- |
| Bahasa | Indonesia (utama) dan Inggris, termasuk isi kursus |
| Tema | Terang dan gelap, mengikuti sistem, tanpa kedip saat dimuat |
| Ponsel | Semua layar bisa dipakai mulai lebar 360 px, target sentuh minimal 44 px |
| Aksesibilitas | Kontras WCAG AA, navigasi keyboard, `prefers-reduced-motion` dihormati |
| Keamanan | Penilaian, poin, dan kuncian dijalankan di server. Solusi tidak dikirim ke browser sebelum haknya terbuka |
| Lisensi | Semua font OFL, semua pustaka MIT, ISC, atau Apache |

## 7. Stack

Sama dengan roc_tax: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Prisma 7, PostgreSQL, better-auth, lucide-react, Zod, Vitest, Playwright. PostgreSQL lokal berjalan tanpa Docker lewat `embedded-postgres`.

## 8. Data

| Tabel | Isi |
| --- | --- |
| User, Session, Account, Verification, RateLimit | Akun dan sesi |
| LessonProgress | Pelajaran yang selesai |
| PracticeProgress | Percobaan, petunjuk, solusi, waktu berhasil, jawaban terakhir |
| PointEntry | Buku besar poin, unik per pengguna dan sumber |
| ActivityDay | Jumlah aktivitas per hari |
| UserBadge, Certificate | Penghargaan |
| Order | Pesanan akses penuh, nomor invoice, data pembeli, dan keputusan admin |
| OrderEvent | Riwayat pesanan: dibuat, email, diterima, ditolak |

Isi kursus dan latihan ada di `src/content` pada rilis 1, lalu pindah ke database saat CMS dibuat.

## 9. Keputusan yang menunggu pemilik

1. Logo asli dalam SVG. Logo saat ini digambar ulang dari capture.
2. Nomor WhatsApp dan rekening untuk instruksi pembayaran.
3. Kredensial Google OAuth dan SMTP.
4. Teks kebijakan privasi dan syarat layanan, wajib sebelum login Google dibuka untuk umum.
5. Cara memindahkan pembeli lama ke akun baru.
