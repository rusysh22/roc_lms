# Progres

Diperbarui 2 Januari 2027.

## Rilis 1

| Bagian | Status | Bukti |
| --- | --- | --- |
| PRD, alur, desain, kuncian | Selesai | Folder `docs/` |
| Mesin rumus, 56 fungsi | Selesai | `tests/unit/engine.test.ts` |
| 15 kursus, 5 studi kasus (25 tahap), 95 soal, dua bahasa. Materi contoh | Selesai | `tests/unit/content.test.ts` memeriksa setiap soal bisa diselesaikan dan menolak jawaban ketikan |
| Lembar kerja interaktif, desktop dan ponsel | Selesai | `tests/e2e/flow.spec.ts`, `mobile.spec.ts` |
| Landing page, tema terang dan gelap | Selesai | Ditinjau lewat tangkapan layar |
| Akun email, ganti kata sandi | Selesai | Pengiriman email belum diuji dengan SMTP sungguhan |
| Google SSO | Kode siap | Menunggu kredensial Google dari pemilik |
| Poin, level, hari beruntun, lencana, sertifikat | Selesai | Uji E2E, termasuk dua tab yang mengirim bersamaan |
| Pesanan, invoice PDF, email otomatis, rincian transaksi, dan pesanan yang dicatat pemilik | Selesai | `invoice.test.ts` mengirim ke server email tiruan, `orders.spec.ts` |
| Pemilik membuat akun peserta dengan undangan atau kata sandi | Selesai | `learners.spec.ts` |
| Sertifikat kelulusan dan kompetensi: PDF, QR, nomor, penanda tangan, cabut | Selesai | `certificate.test.ts`, `round9.spec.ts` |
| Webinar, sharing session, video lepas, kalender | Selesai | `talks.test.ts`, `round9.spec.ts` |
| Kategori konten bebas, thumbnail YouTube, tontonan, dan suka | Selesai | `round9.spec.ts` |
| Halaman cek sertifikat dan tanda Live di menu | Selesai | `round9.spec.ts` |
| Komunitas: grup, saluran, peserta paling rajin | Selesai | `round9.spec.ts` |
| Data dummy untuk academy dan studio, `npm run db:demo` | Selesai | Tangkapan layar |
| Sidebar, menu grid, beranda, footer hanya di halaman publik | Selesai | `flow.spec.ts` dan tangkapan layar terang, gelap, ponsel |
| Panah saat mengetik rumus, pesta saat selesai, gulir dan tombol berdetak, timer baca | Selesai | `flow.spec.ts` |
| Pesan, konfirmasi, dropdown, dan sakelar standar | Selesai | `copy.test.ts` menolak bawaan browser |
| Avatar ninja, editor, kartu ninja | Selesai | `ninja.test.ts`, `flow.spec.ts` |
| Simulasi di halaman masuk, soal bergantian di landing | Selesai | `ninja.test.ts` memeriksa setiap soal |
| Tema studio untuk CMS | Selesai | Tangkapan layar terang, gelap, ponsel |
| Daftar peserta: cari, filter, urutkan, halaman, aksi massal | Selesai | `cms.spec.ts`, dicoba dengan 20.000 peserta |
| Tombol pintas Excel dengan bubble penjelas, warna alamat, kesalahan merah | Selesai | `guide.spec.ts`, `lock.test.ts` |
| Ganti bahasa di latihan dan pelajaran tanpa kehilangan jawaban | Selesai | `guide.spec.ts` |
| Animasi perpindahan, geser untuk menyusun, contoh isian | Selesai | `guide.spec.ts`, tangkapan layar |
| Tutorial bubble chat, Beranda ninja, jalur belajar, promo | Selesai | `guide.spec.ts`, `cms.spec.ts` |
| Suasana sidebar musiman yang diatur pemilik | Selesai | `season.test.ts`, `billing.spec.ts`, tangkapan layar 8 suasana |
| Harga sekali bayar, bulanan, tahunan, dan tautan pembayaran lain | Selesai | `billing.test.ts`, `billing.spec.ts` |
| Integrasi Berlanggan: paket, kode lisensi, webhook | Kode siap | Diuji dengan server tiruan. Menunggu produk dan rahasia webhook dari pemilik |
| Papan latihan Pivot Table, grafik, conditional formatting, dan filter di dalam pelajaran, tanpa poin | Selesai | `lab.test.ts`, tangkapan layar |
| Lencana kursus, bubble chat di landing, panel misi, warna sel terbagi, tumpukan salju | Selesai | Tangkapan layar |
| Pengaturan bertab, ganti kata sandi, perangkat, unduh data sendiri, tangga pangkat | Selesai | `flow.spec.ts`, `round7.spec.ts` |
| Satu atau dua bahasa, dipilih pemilik | Selesai | `billing.spec.ts` |
| Tombol pintas dan kamus rumus terbatas tanpa akses penuh | Selesai | `round7.spec.ts` |
| Rincian peserta dan analisa pasar | Selesai | `about.test.ts`, `round7.spec.ts` |
| Ekspor dan impor soal, kursus, peserta, dan pesanan | Selesai | `workbook.test.ts`, `round7.spec.ts` |
| Analitik pengunjung: asal, kampanye, perjalanan sampai membayar, pembuat tautan kampanye | Selesai | `traffic.test.ts`, `analytics.spec.ts` |
| Calon pembeli: nilai minat, tindak lanjut, unduh kontak berizin | Selesai | `traffic.test.ts`, `analytics.spec.ts` |
| Analitik keamanan: gagal masuk, pemindai, akun dipakai bersama, pertahanan situs | Selesai | `traffic.test.ts`, `analytics.spec.ts` |
| CMS pemilik: kursus, studi kasus, soal, pesanan, peserta, pengaturan | Selesai | `tests/e2e/cms.spec.ts` |

## Sebelum dibuka untuk umum

- [ ] Kredensial Google OAuth dan SMTP
- [ ] Nomor WhatsApp, cara pembayaran, dan identitas di invoice di CMS, menu Pengaturan
- [ ] `AUTH_PROXY_IP_HEADER` sesuai proxy server. Tanpa ini, pengunjung dan sumber serangan tidak bisa dibedakan
- [ ] Teks privasi dan ketentuan ditinjau pemilik. Drafnya sudah tayang
- [ ] Bila berlangganan: produk Berlanggan, rahasia webhook, dan teks Ketentuan yang masih menyebut sekali bayar
- [ ] Halaman Privasi yang tayang ditambah penjelasan pertanyaan profil, nomor WhatsApp, catatan kunjungan, dan catatan keamanan. Teks barunya ada di `src/content/seed.ts`
- [ ] Tautan grup, penanda tangan sertifikat, dan webinar pertama di studio
- [ ] Materi contoh ditinjau pemilik
- [ ] Logo SVG asli dan foto pengajar resolusi penuh
- [ ] Pemindahan pembeli lama

## Rilis 2

- [ ] Pendaftaran dan pengingat email untuk webinar
- [ ] Pemindahan 47 video ke blok video, bisa lewat CMS
- [ ] Email ke pemilik saat ada temuan keamanan yang serius
- [ ] Payment gateway lain, lewat `settleOrder()`
- [ ] Pengingat email untuk hari beruntun

## Rilis 3

- [ ] Dataset untuk diunduh
- [ ] Blog
- [ ] Portofolio publik
- [ ] Papan Pivot Table dan grafik sebagai soal berpoin di menu Latihan, dinilai di server
