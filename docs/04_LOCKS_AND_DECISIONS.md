# Kuncian dan keputusan

Bagian pertama berisi aturan apa yang terkunci bagi peserta. Bagian kedua berisi keputusan proyek yang sudah dikunci.

## 1. Kuncian akses

Semua kuncian diperiksa di server melalui `src/server/access.ts`. Ikon gembok di layar hanya penanda.

| Kuncian | Terbuka ketika | Yang dilihat peserta |
| --- | --- | --- |
| Akun | Peserta sudah masuk | Diarahkan ke halaman masuk, lalu kembali ke tujuan semula |
| Akses penuh | Pesanan dikonfirmasi admin, atau lisensi Berlanggan aktif. Tertutup lagi saat masanya habis | Gembok dan tombol ke halaman harga |
| Urutan pelajaran | Pelajaran sebelumnya selesai | Gembok, tautan ke pelajaran yang harus selesai dulu |
| Petunjuk | Dibuka satu per satu, minus 2 poin | Biaya disebut sebelum dibuka |
| Solusi | Latihan berhasil, atau sudah 3 percobaan gagal | Sisa percobaan sebelum terbuka |
| Poin | Aktivitas belum pernah diberi poin | Mengerjakan ulang tetap bisa, tanpa poin |
| Sertifikat | Semua pelajaran kursus selesai, atau semua syarat kompetensi terpenuhi | Jumlah yang tersisa untuk setiap syarat |
| Admin | Peran admin di database | Halaman tidak ditemukan |

### Batas gratis dan akses penuh

| Isi | Gratis | Akses penuh |
| --- | --- | --- |
| Kursus | Modul pertama tiap kursus | Semua modul |
| Latihan | Latihan pertama tiap fungsi | Semua latihan |
| Kasus kerja | Satu kasus | Semua kasus |
| Kamus rumus, peringkat, statistik | Semua | Semua |
| Sertifikat | Tidak bisa, karena modul lanjutan terkunci | Ya |

## 2. Keputusan terkunci

| Kode | Keputusan | Alasan |
| --- | --- | --- |
| D01 | Stack mengikuti roc_tax | Satu pola untuk semua proyek Next.js |
| D02 | Satu aplikasi di akar folder, tanpa monorepo | Hanya ada satu aplikasi |
| D03 | Mesin rumus dibuat sendiri di `src/lib/sheet` | HyperFormula berlisensi GPL atau komersial. Mesin sendiri berjalan sama di browser dan server |
| D04 | Penilaian memakai data yang diubah | Jawaban yang diketik manual tertolak |
| D05 | Poin disimpan sebagai buku besar dengan kunci unik | Klik ganda dan permintaan paralel tidak menggandakan poin |
| D06 | Isi kursus ada di database dan diubah lewat CMS. `src/content` hanya isi awal | Pemilik bisa mengubah sendiri. Isi awal tetap diuji otomatis |
| D07 | Satu paket sekali bayar. Harga awal Rp99.000, diatur lewat CMS | Disetujui pemilik untuk sementara. Payment gateway menyusul |
| D08 | Google SSO aktif dari variabel lingkungan | Bisa dinyalakan tanpa mengubah kode |
| D09 | Admin hanya diberikan lewat skrip | Tidak ada celah menjadi admin dari pendaftaran |
| D10 | Latihan bisa dicoba tanpa akun | Pengunjung merasakan produk sebelum mendaftar |
| D11 | Studi kasus disimpan sebagai kursus dengan `kind: "case"` | Kemajuan, kuncian, dan poin memakai aturan yang sama. Tidak ada sertifikat |
| D12 | Alamat kursus, pelajaran, dan soal tidak berubah setelah dibuat | Kemajuan peserta menunjuk ke alamat itu |
| D13 | Menghapus di CMS hanya menandai status `DELETED` | Riwayat peserta tetap utuh dan isi awal tidak muncul lagi |
| D14 | Soal baru harus lolos pemeriksaan yang sama dengan penilaian sebelum terbit | Tidak ada soal yang mustahil dikerjakan atau bisa ditebak |
| D15 | Admin melihat draf dan melewati semua kuncian | Bisa meninjau sebelum terbit |
| D16 | Timer bacaan adalah perkiraan. Melewati tetap menyelesaikan pelajaran dengan poin yang sama | Pembaca cepat tidak dihukum |
| D17 | Avatar ninja disimpan sebagai kode bagian, bukan gambar | Tidak ada unggahan yang perlu dimoderasi |
| D18 | Alat ninja terbuka lewat level dan diperiksa di server | Memberi alasan untuk terus berlatih |
| D19 | Kartu ninja hanya menampilkan peserta yang mau tampil di peringkat | Privasi mengikuti satu pengaturan |
| D20 | Daftar peserta disaring, diurutkan, dan dibagi halaman di server. Pilihannya tersimpan di alamat halaman | Tetap ringan saat peserta puluhan ribu |
| D21 | Aksi massal tidak pernah mengubah pemilik dan tidak mengganti tanggal akses yang sudah ada | Mencegah salah klik merusak riwayat |
| D22 | Beranda tampil walau kursus belum dipilih | Pemilik dan pengguna Google tidak terjebak di halaman pilihan |
| D23 | Promo hanya berisi tulisan pemilik dan harga asli. Tidak ada hitung mundur palsu | Menjaga kepercayaan |
| D24 | Tautan promo hanya halaman situs atau `https://` | Mencegah skrip di tautan |
| D25 | Ctrl+R mengisi ke kanan hanya saat lebih dari satu kolom dipilih | Muat ulang browser tetap berfungsi |
| D26 | Akses dibaca lewat `hasAccess()`. `premiumUntil` kosong berarti selamanya | Sekali bayar dan langganan memakai aturan yang sama |
| D27 | Webhook Berlanggan hanya petunjuk. Status selalu ditanyakan lagi ke `/v1/validate` | Kiriman berulang, terlambat, atau tertukar urutannya tidak merusak akses |
| D28 | Gangguan jaringan tidak pernah menutup akses | Sesuai aturan Berlanggan. Akses berakhir di tanggal lisensi ditambah masa tenggang |
| D29 | Lisensi tidak bisa menutup akses yang diberikan pemilik | Pembeli lama aman saat model bisnis berubah |
| D30 | Rahasia pembayaran hanya di variabel server. Kode lisensi dan token tidak dikirim ke browser | CMS dan halaman peserta tidak bisa membocorkannya |
| D31 | Lisensi terbuka otomatis hanya untuk email yang terverifikasi | Orang lain tidak bisa mengambil pembelian dengan mendaftar memakai email pembeli |
| D32 | Suasana sidebar mengikuti kalender Asia/Jakarta sejak awal, dan momen buatan pemilik didahulukan | Langsung hidup tanpa diatur. Awal Ramadan bisa berbeda sehari dari sidang isbat, dan pemilik bisa menggantinya dengan momen sendiri |
| D33 | Impor selalu diperiksa dulu dengan menjalankan pekerjaan yang sama lalu membatalkannya | Hasil pemeriksaan tidak pernah berbeda dari hasil impor |
| D34 | Isi baru dari impor menjadi draf. Isi yang sudah ada mempertahankan statusnya | Tidak ada isi buatan AI yang tayang tanpa ditinjau |
| D35 | Kolom `akses` di berkas peserta selalu kosong saat diekspor | Berkas lama tidak bisa mencabut akses pembeli baru |
| D36 | Nomor WhatsApp peserta hanya disimpan dengan izin | Pertanyaan profil boleh dilewati |
| D37 | Papan latihan dinilai di browser, jadi tidak memberi poin | Jawabannya bisa dilihat di browser |
| D38 | Tombol yang terkunci tidak dikirim ke browser | Kuncian tidak bisa dibuka lewat alat pengembang |
| D39 | Dengan satu bahasa, alamat bahasa lain dialihkan. Teksnya tetap disimpan | Bahasa bisa dinyalakan lagi kapan saja |
| D40 | Nama dan email pembeli disalin ke pesanan | Invoice lama tidak berubah saat akun berubah |
| D41 | Email dikirim setelah jawaban ke pembeli, dan kegagalannya hanya dicatat | Pembayaran tidak boleh gagal karena server email |
| D42 | Invoice PDF dibuat setiap diminta, tidak disimpan | Selalu cocok dengan status terakhir |
| D43 | Data dummy hanya berjalan di database lokal atau situs preview yang disebut namanya, berkode `demo-`, dan bisa dihapus sekaligus | Tidak pernah tercampur dengan akun sungguhan |
| D44 | Akun yang dibuat pemilik dianggap emailnya sudah benar, dan perannya selalu peserta | Peserta langsung bisa masuk. Peran pemilik tidak bisa diberikan dari halaman ini |
| D45 | Webinar dan video lepas punya menu sendiri bernama Konten, terpisah dari kursus | Tidak punya pelajaran, urutan, atau poin, jadi tidak mengacaukan kemajuan |
| D46 | Tautan sesi, kode video, dan tautan grup hanya dikirim ke orang yang boleh membukanya | Tautan tidak bisa dibaca dari sumber halaman |
| D47 | Nomor sertifikat naik terus dan tidak dipakai ulang, juga setelah dicabut | Satu nomor selalu berarti satu sertifikat |
| D48 | Poin dan hari beruntun tidak bisa menjadi syarat sertifikat | Sertifikat berbicara tentang kemampuan |
| D49 | Cek sertifikat dengan nomor juga meminta nama pemegang | Nomornya berurutan, jadi tanpa nama daftar pemegang bisa disalin orang |
| D50 | Tanda Live di menu mengikuti jam di browser | Tetap benar walau halaman dibuka berjam-jam |
| D51 | Thumbnail YouTube diteruskan server lewat `/api/talks/[slug]/thumb` | Gambarnya asli, tetapi kode video terkunci tidak bocor dan browser belum menghubungi YouTube sebelum tombol putar ditekan |
| D52 | Tontonan dihitung saat tombol putar ditekan, sekali sehari per browser, terpisah dari angka YouTube | Tidak butuh kunci API, dan menunjukkan minat peserta di situs ini |
| D53 | Kategori konten dibuat pemilik. Kategori yang masih dipakai tidak bisa dihapus | Tidak ada konten yang kehilangan kategori |
| D54 | Platform komunitas dikenali dari tautan dan bisa dipilih sendiri | Tautan pendek seperti bit.ly tidak menunjukkan tujuannya |
| D55 | PDF sertifikat tanpa watermark hanya untuk pemegang dan pemilik situs. Pengunjung lain melihat halaman cek dengan watermark | Orang yang memindai QR tidak ikut mendapat berkas bersih untuk diubah |
| D56 | Keaslian ditentukan oleh QR dan halaman cek, bukan oleh gambarnya | Gambar apa pun bisa ditiru. Teks mikro dan jalinan garis hanya membuat tiruan lebih mudah terlihat |
| D57 | Kunjungan dihitung sendiri di database, tanpa Google Analytics | Tidak ada data peserta yang keluar, dan pembayaran bisa dihubungkan dengan asal kunjungannya |
| D58 | Pengunjung dikenali dengan kode yang berganti setiap hari, tanpa alamat IP. Permintaan browser untuk tidak dilacak dihormati | Cukup untuk menghitung, tidak cukup untuk mengikuti seseorang |
| D59 | Asal pertama pendaftar disimpan sekali, hanya untuk akun yang berumur kurang dari sehari | Iklan tidak mendapat nama dari peserta lama yang kebetulan mengkliknya |
| D60 | Nomor calon pembeli hanya tampil dan terunduh bila orangnya mengizinkan dan tidak di bawah 18 tahun | Izin diperiksa di server, apa pun filter yang dipilih |
| D61 | Catatan keamanan menyimpan kode dan sebagian alamat jaringan, selama 90 hari. Catatan kunjungan selama 400 hari | Cukup untuk memblokir jaringan di hosting atau firewall. Setahun lebih supaya bulan yang sama bisa dibandingkan |
| D62 | Halaman keamanan memberi tahu, tidak memblokir. Pembatasan percobaan masuk tetap berjalan sendiri | Blokir otomatis bisa mengunci satu kantor yang berbagi alamat |

## 3. Batas mesin rumus

Didukung: rumus per sel, rentang, alamat `$`, dan fungsi di kamus rumus.
Belum didukung di lembar kerja: Pivot Table, grafik, array dinamis, antar lembar, format bersyarat. Pivot, grafik, format bersyarat, dan filter dilatih di papan latihan di dalam pelajaran (`src/lib/lab.ts`).
