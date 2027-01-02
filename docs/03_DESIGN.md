# Desain

## 1. Arah

Dasarnya roc_tax: permukaan netral, garis tipis, sudut 8 px, navigasi gelap, warna hanya untuk makna. Ciri khasnya diambil dari bidangnya sendiri, yaitu lembar kerja. Kepala kolom, nomor baris, garis sel, dan kotak seleksi menjadi bahasa visual. Satu-satunya ilustrasi adalah ninja, yang sekaligus menjadi avatar peserta.

Satu elemen yang diingat orang: **hero adalah lembar kerja sungguhan**. Judul berada di sel gabungan, dan tabel di sebelahnya bisa langsung diubah.

## 2. Larangan

Diperiksa otomatis oleh `tests/unit/copy.test.ts`.

| Dilarang | Pengganti |
| --- | --- |
| Teks kecil di atas judul (eyebrow) | Judul langsung |
| Tanda pisah panjang dan strip ganda | Koma, titik, atau kalimat baru |
| Titik tengah sebagai pemisah | Jarak, garis, atau baris baru |
| Titik koma di teks tampilan | Dua kalimat |
| Ikon petir | Ikon sesuai arti: piala untuk poin, api untuk hari beruntun |
| Label berbentuk pil | Teks polos, atau kotak sudut 4 px bila butuh status |
| Gradasi ungu, emoji sebagai ikon | Warna solid dan ikon lucide |
| Kaca buram di luar jendela pop-up | Permukaan solid |
| `alert`, `confirm`, dan `select` bawaan browser | `toast`, `ask`, dan `Combo` |
| Huruf kapital semua berjarak lebar | Kalimat biasa |

## 3. Font

| Font | Dipakai untuk | Alasan |
| --- | --- | --- |
| Schibsted Grotesk | Judul, isi, tombol | Dirancang untuk ruang redaksi berita, punya karakter di ukuran besar dan tetap nyaman dibaca |
| Martian Mono | Rumus dan alamat sel | Lebar dan jelas, `0` dan `O` tidak tertukar |

Keduanya berlisensi OFL dan disajikan dari server sendiri.

Skala: 13, 15, 17, 20, 24, 32, 44, 64 px. Judul besar memakai tebal 700 dan jarak huruf sedikit rapat.

## 4. Warna

| Token | Terang | Gelap | Makna |
| --- | --- | --- | --- |
| `primary` | `#107c41` | `#33c481` | Hijau Excel, tindakan utama |
| `navbar` | `#082a18` | `#081c11` | Sidebar dan bar atas |
| `background` | `#eff4ef` | `#060a08` | Latar |
| `surface` | `#ffffff` | `#0f1713` | Kartu dan tabel |
| `foreground` | `#07100b` | `#f5faf6` | Teks |
| `points` | `#9a4a00` | `#ffb84d` | Poin dan hari beruntun |
| `danger` | `#b81d1d` | `#ff8f88` | Salah, hapus |

Hijau dipakai untuk tindakan dan keberhasilan. Oranye hanya untuk poin dan hal yang menunggu. Sampul kursus dan menu grid memakai enam warna `--cover-*` yang pekat dengan motif garis sel. Warna rentang rumus (biru, merah, ungu) hanya muncul di dalam lembar kerja, sama seperti di Excel.

### Studio pemilik

CMS memakai tema sendiri: biru malam dan emas, dengan nama "excelhack studio". Pemilik langsung tahu sedang berada di sisi mana. Status aktif tetap hijau (`--on`) di kedua sisi.

### Suasana sidebar

Delapan suasana musiman: Idulfitri, Ramadan, Imlek, Natal, tahun baru, Kemerdekaan, liburan sekolah, dan musim semi. Warnanya ada di `[data-season]` pada `globals.css` dan hanya berlaku di sidebar dan bar atas ponsel. Isi halaman tetap hijau Excel, studio pemilik tetap biru malam dan emas.
Setiap suasana punya hiasan gantung, butiran halus di belakang menu, dan topi untuk ninja peserta. `season.test.ts` memeriksa kontras setiap warna.

## 5. Komponen standar

| Kebutuhan | Komponen | Aturan |
| --- | --- | --- |
| Pesan berhasil, gagal, peringatan | `toast` | Pojok kanan atas, selalu di bawah bar `data-bar` supaya tombol Simpan bebas. Hijau berhasil, biru info, kuning peringatan, merah gagal. Ada garis sisa waktu, berhenti saat disentuh. Di ponsel selebar layar |
| Konfirmasi | `ask` | Jendela kaca di tengah. Tombol menyebut tindakannya. Hapus berwarna merah |
| Nyala atau mati | `Switch` | Warna, ikon, dan posisi berubah bersama |
| Status | `Badge` | Selalu ikon dan teks, tidak hanya warna |
| Pilihan sedikit | `Segmented` | Satu bingkai, satu baris. Di ponsel bisa digeser |
| Pilihan banyak | `Combo` | Selalu ada kotak cari, bisa dipakai lewat keyboard |
| Daftar yang bisa disusun | `Flow` | Isi meluncur ke tempat barunya, bisa digeser lewat pegangan `data-grip`, tombol panah tetap ada |
| Tutorial | `Tour` | Layar kabur kecuali bagian yang dijelaskan, bisa dilewati, terbuka sekali per orang |
| Penjelasan di sel | `Tell` | Bubble ninja menunjuk sel, tidak menutup selnya dan tidak mengambil fokus |
| Ganti bahasa saat belajar | `Languages` | Di sebelah tautan kembali, di menu samping, dan di bar atas ponsel |
| Isian kosong | `placeholder` | Selalu contoh nyata, diawali "Contoh:" |
| Menunggu | Ninja dan sel yang terisi | Baru muncul setelah 180 ms supaya halaman cepat tidak berkedip |

## 6. Animasi

| Momen | Gerak | Durasi |
| --- | --- | --- |
| Hero dimuat | Seleksi berpindah, rumus terketik, hasil muncul | 3,5 detik, sekali |
| Rumus dihitung | Sel yang berubah berkedip hijau pucat | 500 ms |
| Jawaban benar | Gelombang hijau menyebar dari sel target ke sel sekitar | 700 ms |
| Jawaban salah | Sel yang salah bergeser kiri kanan | 300 ms |
| Soal selesai | Latar menjadi kaca buram, konfeti dan bintang ninja meletus, ninja muncul | 3 detik |
| Langkah berikutnya siap | Halaman bergulir ke tombol, tombol berdetak | 1,3 detik, 12 kali |
| Poin masuk | Angka menghitung naik, bar level terisi | 800 ms |
| Kartu saat digulir | Naik 12 px sambil muncul | 400 ms |
| Isi halaman tampil | Naik sedikit, bergantian | 420 ms |
| Urutan berubah | Meluncur, lalu menyala sebentar | 340 ms |
| Ninja disapa | Hilang dalam asap lalu kembali dengan tips lain | 520 ms |
| Sel terkunci disentuh | Baris merah penuh, sel dan bubble bergetar | 390 ms |
| Menu dan dialog | Muncul dari titik asalnya | 140 ms |

Warna di lembar kerja: kuning untuk sel jawaban, hijau berbingkai untuk pilihan, dan satu warna untuk setiap alamat di rumus. Alamat yang sama dua kali tampil sebagai dua garis bersusun dengan tanda 2x.

Semua memakai CSS `transform` dan `opacity`. Saat `prefers-reduced-motion` aktif, hasil akhir langsung tampil.

## 7. Pola tata letak

- Lebar isi dibatasi kelas `wrap`. Lembar kerja memakai lebar penuh.
- Judul rata kiri di semua halaman.
- Aplikasi memakai **sidebar** bergaya kolom lembar kerja: baris bernomor, halaman aktif tampil sebagai sel terpilih. Bisa dikecilkan, dan otomatis kecil di halaman belajar.
- **Menu grid** (Semua menu) dan ubin di beranda membuka semua bagian dengan satu klik.
- Kursus dan studi kasus tampil sebagai kartu bersampul warna. Data seperti pesanan dan peserta tetap berupa baris.
- Footer hanya ada di halaman publik: landing, harga, sertifikat, privasi, dan ketentuan.
- Teks seperlunya. Satu judul, tanpa kalimat pembuka bila judulnya sudah jelas.
- Satu tombol hijau per layar. Sisanya bergaris atau teks.
- Tidak ada daftar tanpa batas: pakai `Paged` untuk halaman, atau `ScrollBox` yang bergulir di dalam bingkainya.
- Tombol ikon memakai `Act`: labelnya melebar saat disentuh, merah penuh untuk hapus.
- Pangkat tampil sebagai plat (`Rank`) yang makin mewah di level tinggi. Lencana kursus memakai `src/content/crests.ts`.
- Salju dan hiasan lain menumpuk pada setiap bingkai bertanda `data-ledge`, satu tumpukan per bingkai.
- Status kosong selalu berisi satu kalimat dan satu tombol.

- Bagian Sertifikasi (`.vault`) selalu gelap dan emas di kedua tema. Logam segel menandai tingkat: hijau, perak, emas, hitam emas.
- Sertifikat digambar dari satu daftar bentuk di `src/lib/certificate.ts` untuk layar dan PDF. Hurufnya Libre Caslon dan Schibsted Grotesk.
- Kartu video memakai thumbnail YouTube lewat server sendiri. Bila gambarnya gagal dimuat, tampil sampul buatan sendiri dengan ninja.
- Ucapan musiman ada di tombol ninja di samping Semua menu, jadi tidak mengambil tempat dari daftar menu.
- Contoh sertifikat selalu memakai watermark CONTOH. Sertifikat yang sudah terbit memakai watermark nama situs dan nomornya saat tampil di web.
- Tiap level sertifikat menambah sesuatu dari level sebelumnya: hijau dengan bingkai anyaman, perak dengan daun laurel dan medali sudut, emas dengan sinar dan pita, lalu hitam dengan tinta emas.
- Halaman Analitik dimulai dari jawaban, baru rinciannya: empat angka dengan pembanding, atau satu kalimat tentang keadaan situs. Tiap temuan keamanan menyebut apa yang harus dilakukan.
- Nilai minat calon pembeli selalu disertai alasannya.
- Latar sertifikat berisi teks mikro dan jalinan garis yang mengikuti nama dan kode pemegangnya.
- Kartu grup memakai warna dan logo tempatnya melalui `data-channel`.

## 8. Ponsel

- Peserta memakai bar bawah berisi lima ikon dengan label: Beranda, Kursus, Studi kasus, Latihan, Menu. Menu membuka menu grid.
- Halaman latihan berubah menjadi tab Soal dan Lembar. Bar rumus menempel di atas lembar, dengan baris tombol `=`, `(`, `)`, `:`, `,`, `"`, `$`.
- Tabel lebar bergulir di dalam wadahnya, halaman tidak ikut bergeser.

## 9. Nada tulisan

Santai dan langsung, memakai "kamu". Tombol menyebut apa yang terjadi: "Periksa jawaban", bukan "Submit". Pesan salah menyebut sel dan cara memperbaikinya.
