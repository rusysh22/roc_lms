# Progres

Diperbarui 27 Desember 2026.

## Rilis 1

| Bagian | Status | Bukti |
| --- | --- | --- |
| PRD, alur, desain, kuncian | Selesai | Folder `docs/` |
| Mesin rumus, 56 fungsi | Selesai | `tests/unit/engine.test.ts` |
| 8 kursus, 5 studi kasus (25 tahap), 82 soal, dua bahasa. Materi contoh | Selesai | `tests/unit/content.test.ts` memeriksa setiap soal bisa diselesaikan dan menolak jawaban ketikan |
| Lembar kerja interaktif, desktop dan ponsel | Selesai | `tests/e2e/flow.spec.ts`, `mobile.spec.ts` |
| Landing page, tema terang dan gelap | Selesai | Ditinjau lewat tangkapan layar |
| Akun email, ganti kata sandi | Selesai | Pengiriman email belum diuji dengan SMTP sungguhan |
| Google SSO | Kode siap | Menunggu kredensial Google dari pemilik |
| Poin, level, hari beruntun, lencana, sertifikat | Selesai | Uji E2E, termasuk dua tab yang mengirim bersamaan |
| Pesanan dan konfirmasi admin | Selesai | Uji E2E |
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
| CMS pemilik: kursus, studi kasus, soal, pesanan, peserta, pengaturan | Selesai | `tests/e2e/cms.spec.ts` |

## Sebelum dibuka untuk umum

- [ ] Kredensial Google OAuth dan SMTP
- [ ] Nomor WhatsApp dan cara pembayaran di CMS, menu Pengaturan
- [ ] `AUTH_PROXY_IP_HEADER` sesuai proxy server
- [ ] Teks privasi dan ketentuan ditinjau pemilik. Drafnya sudah tayang
- [ ] Bila berlangganan: produk Berlanggan, rahasia webhook, dan teks Ketentuan yang masih menyebut sekali bayar
- [ ] Materi contoh ditinjau pemilik
- [ ] Logo SVG asli dan foto pengajar resolusi penuh
- [ ] Pemindahan pembeli lama

## Rilis 2

- [ ] Pemindahan 47 video ke blok video, bisa lewat CMS
- [ ] Payment gateway lain, lewat `settleOrder()`
- [ ] Pengingat email untuk hari beruntun

## Rilis 3

- [ ] Dataset untuk diunduh
- [ ] Kelas live dan blog
- [ ] Portofolio publik
- [ ] Pivot Table dan grafik di lembar kerja
