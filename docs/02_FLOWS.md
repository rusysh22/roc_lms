# Alur

## 1. Perjalanan utama

```mermaid
flowchart TD
  L[Landing page] --> T[Coba lembar kerja di hero]
  T --> D[Daftar dengan email atau Google]
  L --> D
  D --> W[Pilih tujuan belajar]
  W --> P1[Pelajaran pertama]
  P1 --> H[Beranda peserta]
  H --> K[Lanjutkan kursus]
  H --> PR[Latihan per fungsi]
  H --> C[Kasus kerja]
  K --> S[Sertifikat]
  PR --> PT[Poin, level, lencana]
  C --> PT
  K --> PT
  PT --> H
```

Prinsipnya: setiap layar punya satu tombol utama yang membawa peserta ke langkah berikutnya. Peserta tidak perlu memilih dari menu untuk terus belajar.

## 2. Tamu mencoba dulu

```mermaid
flowchart LR
  A[Tamu buka latihan gratis] --> B[Kerjakan]
  B --> C{Benar?}
  C -- Belum --> F[Umpan balik per sel] --> B
  C -- Ya --> E[Ajakan daftar supaya poin tersimpan]
  E --> G[Daftar] --> A
```

Hasil tamu dinilai tetapi tidak disimpan.

## 3. Pelajaran

```mermaid
flowchart TD
  A[Buka pelajaran] --> B{Punya hak akses?}
  B -- Belum masuk --> C[Halaman masuk]
  B -- Butuh akses penuh --> D[Halaman harga]
  B -- Pelajaran sebelumnya belum selesai --> E[Diarahkan ke pelajaran yang harus selesai dulu]
  B -- Ya --> F{Jenis}
  F -- Bacaan --> T[Timer baca berjalan, boleh dilewati]
  T --> G[Pelajaran selesai]
  F -- Kuis --> H[Semua jawaban benar]
  F -- Latihan --> I[Lulus penilaian server]
  G --> J[Poin masuk]
  H --> J
  I --> J
  J --> K{Pelajaran terakhir?}
  K -- Tidak --> L[Pelajaran berikutnya]
  K -- Ya --> M[Bonus kursus dan sertifikat]
```

## 4. Mengerjakan latihan

```mermaid
sequenceDiagram
  participant P as Peserta
  participant B as Browser
  participant S as Server
  P->>B: Tulis rumus
  B->>B: Hitung langsung, tampilkan hasil
  P->>B: Periksa jawaban
  B->>S: Kirim isi sel yang boleh diubah
  S->>S: Cek hasil, fungsi wajib, data yang diubah
  S->>S: Simpan percobaan, poin, lencana dalam satu transaksi
  S-->>B: Hasil per sel dan poin
  B-->>P: Animasi sel atau pesan perbaikan
```

- Jawaban yang belum dikirim, pilihan kuis, dan sisa waktu baca disimpan di tab lewat `useDraft`, jadi ganti bahasa atau muat ulang tidak menghapusnya.
- Tombol pintas Excel: F2, F4, Alt+=, Ctrl+D, R, Enter, C, X, V, Z, Y, A, Home, dan panah. Setiap yang berhasil dijelaskan bubble di selnya.
- Petunjuk dibuka satu per satu dari server.
- Solusi terbuka setelah berhasil atau setelah 3 percobaan gagal.

## 5. Akses penuh

```mermaid
stateDiagram-v2
  [*] --> Menunggu: Peserta membuat pesanan
  Menunggu --> Lunas: Admin mengonfirmasi
  Menunggu --> Ditolak: Admin menolak
  Lunas --> [*]: Akses penuh terbuka
  Ditolak --> Menunggu: Peserta membuat pesanan baru
```

Satu peserta hanya punya satu pesanan yang menunggu. Membuka halaman harga lagi akan membawa ke pesanan yang sama.

### Invoice dan email

1. Pesanan baru langsung punya nomor invoice, misalnya `INV/2026/12/00042`. Bulannya mengikuti waktu Jakarta, angka terakhirnya tidak pernah berulang.
2. Pembeli menerima email berisi rincian dan invoice PDF. Email berikutnya terkirim saat pembayaran diterima atau ditolak, lengkap dengan alasannya.
3. Pembeli membuka invoice di halaman pesanannya. PDF hanya bisa diunduh pembeli dan pemilik.
4. Pemilik melihat semua pesanan di satu tabel: cari, saring status dan waktu, urutkan, dan atur jumlah baris. Rincian pesanan berisi invoice, pembeli, riwayat transaksi, dan catatan pribadi.
5. Penjualan lewat chat dicatat di **Buat pesanan**. Bila sudah dibayar, akses langsung terbuka.

Nama dan email pembeli disimpan di pesanan, jadi invoice lama tidak berubah saat pembeli mengganti namanya. Identitas penjual diatur di Pengaturan, bagian Identitas di invoice. Email memakai `SMTP_*` di server. Bila belum diatur atau gagal, pesanan tetap berjalan, riwayat mencatat "Email belum terkirim", dan pemilik bisa mengirim ulang.

### Peserta yang dibuat pemilik

Menu Peserta, tombol **Tambah peserta**. Pemilik memilih cara masuk pertama:

- Tautan undangan: berlaku 7 hari, sekali pakai, peserta membuat kata sandinya sendiri. Dikirim lewat email bila SMTP siap, dan selalu bisa disalin.
- Kata sandi: diketik atau dibuat acak, tampil sekali untuk disalin.

Aksesnya bisa gratis, penuh selamanya, atau penuh sampai tanggal tertentu.

### Tiga cara menerima pembayaran

Pemilik memilih di CMS, menu Pengaturan, bagian Harga dan pembayaran.

| Pilihan | Peserta | Akses dibuka oleh |
| --- | --- | --- |
| Transfer manual | Membuat pesanan, transfer, kirim bukti | Pemilik di menu Pesanan |
| Tautan lain | Membuat pesanan, membayar di halaman layanan lain | Pemilik di menu Pesanan |
| Berlanggan | Memilih paket di halaman harga, membayar di berlanggan.web.id, memasukkan kode lisensi di Pengaturan | Berlanggan, otomatis |

Dua pilihan pertama bisa sekali bayar, bulanan, atau tahunan. Membayar lebih awal menambah sisa waktu. Beranda mengingatkan mulai 7 hari sebelum akses berakhir.

### Menyambungkan Berlanggan

1. Buat produk di Berlanggan dengan deliverable `license_key`, batas seat 1, dan paketnya.
2. Tempel alamat produk di CMS, tekan Cek produk, lalu Simpan.
3. Tempel alamat webhook dari CMS ke Berlanggan, menu Produk, Developer webhook. Alamat harus HTTPS yang bisa dibuka dari internet, jadi tidak bisa dari localhost.
4. Isi `BERLANGGAN_WEBHOOK_SECRET` di server. `BERLANGGAN_PRODUCT_SECRET` dan `BERLANGGAN_PUBLIC_KEY` hanya bila produk memakainya.

Tanpa webhook pun akses tetap berjalan: lisensi diperiksa ulang sekali sehari saat peserta membuka situs. Webhook membuat perubahan langsung terasa, dan membuka akses tanpa kode bila email pembeli sama dengan email akun yang sudah terverifikasi.

### Menambah payment gateway lain

Buat route di `src/app/api/webhooks`, periksa tanda tangan dan jumlah bayarnya, lalu panggil `settleOrder(id, true, null)` dari `src/server/orders.ts`. Lama akses mengikuti pesanan.

## 6. Google SSO

```mermaid
flowchart LR
  A[Klik Lanjut dengan Google] --> B[Layar persetujuan Google]
  B --> C[Kembali ke /api/auth/callback/google]
  C --> D{Akun baru?}
  D -- Ya --> E[Pilih tujuan belajar]
  D -- Tidak --> F[Beranda]
```

## 7. Ekspor dan impor

```mermaid
flowchart LR
  A[Unduh data atau format kosong] --> B[Isi di Excel atau dengan AI]
  B --> C[Kirim berkas]
  C --> D[Pemeriksaan, belum ada yang berubah]
  D -- Ada masalah --> B
  D -- Setuju --> E[Impor]
  E --> F[Isi baru menjadi draf]
```

Setiap berkas berisi sheet Panduan (cara mengisi, arti kolom, teks siap pakai untuk AI), sheet data, dan sheet Pilihan (semua nilai yang boleh dipakai). Impor soal dulu, baru kursusnya. Baris berkode `contoh-soal` dan `contoh-kursus` dilewati. Berkas peserta dan pesanan tidak menyertakan teks AI karena berisi data pribadi.

### Webinar

1. Pemilik membuat entri di studio, menu Konten, lalu mengisi jadwal dan tautan sesi.
2. Sebelum mulai: hitung mundur dan tombol simpan ke kalender (`/api/talks/[slug]`). Saat berlangsung: tombol gabung.
3. Setelah selesai, entri menunggu rekaman dan tidak tampil di daftar. Pemilik menempel tautan YouTube, lalu entri pindah ke daftar video.

### Sertifikat

1. `reward()` memanggil `issueCertificates()` setiap ada kegiatan yang selesai, di transaksi yang sama.
2. Milestone yang sudah tercapai sebelum sertifikatnya dibuat bisa diterbitkan lewat tombol di Kemajuan.
3. Isi sertifikat disalin saat terbit, jadi perubahan kursus atau penanda tangan tidak mengubah sertifikat lama.

## 8. Peta halaman

| Alamat (diawali `/id` atau `/en`) | Isi | Siapa |
| --- | --- | --- |
| `/` | Landing page | Semua |
| `/courses`, `/courses/[slug]` | Katalog dan isi kursus | Semua |
| `/learn/[course]/[lesson]` | Pelajaran | Peserta |
| `/practice`, `/practice/[id]` | Daftar latihan dan lembar kerja | Semua, sebagian terkunci |
| `/functions`, `/functions/[name]` | Kamus rumus | Semua |
| `/leaderboard` | Peringkat | Semua |
| `/pricing` | Harga | Semua |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Akun | Tamu |
| `/welcome` | Pilih tujuan | Peserta baru |
| `/dashboard` | Beranda peserta | Peserta |
| `/progress` | Statistik, sertifikasi, lencana | Peserta |
| `/content`, `/content/[slug]` | Jadwal, hitung mundur, rekaman, video | Semua, isi mengikuti akses |
| `/community` | Grup dan saluran, peserta paling rajin | Semua, tautan mengikuti akses |
| `/settings` | Ninja, akun, akses, tentang kamu | Peserta |
| `/orders/[id]` | Instruksi pembayaran dan invoice | Pembeli |
| `/certificate` | Cek sertifikat dengan kode, atau nomor dan nama | Semua |
| `/certificate/[code]` | Verifikasi sertifikat | Semua |
| `/cases`, `/cases/[slug]` | Studi kasus dan tahapnya | Semua |
| `/privacy`, `/terms` | Halaman hukum | Semua |
| `/admin` | Ringkasan CMS | Admin |
| `/admin/orders`, `/admin/learners` | Pesanan dan peserta | Admin |
| `/admin/learners/new` | Membuat akun peserta | Admin |
| `/admin/orders/new`, `/admin/orders/[id]` | Mencatat pesanan, rincian transaksi | Admin |
| `/api/orders/[id]/invoice` | Invoice PDF | Pembeli dan admin |
| `/admin/courses`, `/admin/cases`, `/admin/exercises` | Daftar dan editor isi | Admin |
| `/admin/learners/[id]`, `/admin/learners/market` | Rincian peserta dan analisa pasar | Admin |
| `/admin/data` | Ekspor dan impor | Admin |
| `/admin/settings` | Bahasa situs, harga, cara pembayaran, suasana sidebar, promo, halaman hukum | Admin |
