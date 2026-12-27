# ExcelHack Academy

LMS interaktif untuk belajar Excel. Next.js 16, React 19, Tailwind CSS 4, Prisma 7, PostgreSQL, better-auth.

## Menjalankan

Butuh Node.js 24. Tidak perlu Docker.

```
npm install
npm run dev
```

Perintah kedua membuat `.env`, menyalakan PostgreSQL lokal, menjalankan migrasi, mengisi materi awal, lalu membuka http://localhost:3400.

Menjadikan akun sebagai admin (database harus menyala):

```
npm run admin:grant -- email@contoh.com
```

Setelah itu buka menu **Kelola situs**. Di sana ada kursus, studi kasus, bank soal, pesanan, peserta, dan pengaturan harga serta pembayaran.

Di server produksi, jalankan `npm run db:deploy` setiap rilis. Perintah ini menjalankan migrasi dan menambah materi awal yang belum ada, tanpa menimpa perubahan dari CMS.

## Google SSO

1. Buat OAuth Client jenis Web application di Google Cloud Console.
2. Isi Authorized redirect URI dengan `http://localhost:3400/api/auth/callback/google`, dan alamat produksi dengan pola yang sama.
3. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di `.env`, lalu jalankan ulang.

## Data dummy

`npm run db:demo` mengisi database lokal dengan 93 peserta, puluhan pesanan dalam berbagai keadaan, webinar, grup komunitas, sertifikat, dan draf untuk studio. Daftar akunnya tampil setelah selesai. `npm run db:demo -- clear` menghapus semuanya tanpa menyentuh akun lain. Di server perintah ini menolak jalan, kecuali untuk situs preview yang disebut namanya:

```bash
DEMO_PASSWORD='kata-sandi-sendiri' npm run db:demo -- --site=preview.contoh.com
npm run db:demo -- clear --site=preview.contoh.com
```

Nomor WhatsApp, rekening, dan identitas invoice tidak diisi di server.

## Pemeriksaan

| Perintah | Isi |
| --- | --- |
| `npm test` | Mesin rumus, isi kursus, aturan kuncian, aturan tulisan |
| `npm run test:e2e` | Alur lengkap di browser. Jalankan `npm run db:start` atau `npm run dev` lebih dulu |
| `npm run typecheck`, `npm run lint` | Tipe dan gaya kode |

## Struktur

| Folder | Isi |
| --- | --- |
| `src/content` | Materi awal, kamus rumus, lencana |
| `src/lib/sheet` | Mesin rumus dan penilaian |
| `src/server` | Akses, poin, tindakan server, akun |
| `src/components/sheet.tsx` | Lembar kerja interaktif |
| `src/components/cms` | Editor untuk pemilik |
| `docs` | PRD, alur, desain, kuncian, progres |

Menambah soal: buka CMS, menu Bank soal. Pemeriksaan di editor menolak soal yang solusinya salah atau bisa dilewati dengan mengetik hasilnya.
