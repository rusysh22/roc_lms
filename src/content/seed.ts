import { caseExercises, cases } from "./cases";
import { baseCourses } from "./courses";
import { baseExercises } from "./exercises";
import { moreCourses } from "./more-courses";
import { moreExercises } from "./more-exercises";
import { skillCourses } from "./skill-courses";
import { skillExercises } from "./skill-exercises";
import type { Course, Exercise, SiteData } from "./types";

/**
 * Starting content. `npm run db:seed` copies it into the database once.
 * After that the database is the source and the owner edits it in the CMS.
 */
export const seedCourses: Course[] = [...baseCourses, ...moreCourses, ...skillCourses, ...cases];
export const seedExercises: Exercise[] = [...baseExercises, ...moreExercises, ...skillExercises, ...caseExercises];
export const seedSite: SiteData = {
  price: 99_000,
  priceBefore: 299_000,
  whatsapp: "",
  instructions: "",
  privacy: {
    id: `# Data yang kami simpan
Nama, email, dan kata sandi yang sudah diacak. Bila kamu masuk dengan Google, kami menerima nama, email, dan foto profil.
Kemajuan belajar, jawaban latihan, poin, lencana, sertifikat, dan pesanan.
Jawaban tentang dirimu bila kamu mengisinya, seperti kesibukan, bidang, usia, kota, dan tujuan belajar. Semuanya boleh dikosongkan.
Nomor WhatsApp hanya disimpan bila kamu mengizinkan kami menghubungimu.
Catatan pengelola tentang bantuan yang pernah kamu minta.
Alamat IP dan jenis browser untuk menjaga keamanan sesi masuk.
Kunjungan ke situs ini, seperti halaman yang dibuka, asal kunjungan, dan jenis perangkat. Pengunjung dicatat dengan kode acak yang berganti setiap hari, tanpa alamat IP. Catatannya dihapus setelah 400 hari.
Untuk pemilik akun, asal kunjungan pertama dan kapan terakhir membuka halaman harga.
Catatan keamanan, seperti gagal masuk, dengan sebagian alamat jaringan. Dihapus setelah 90 hari.

# Untuk apa data dipakai
Menyimpan kemajuanmu, membuka akses yang sudah dibeli, dan menerbitkan sertifikat.
Memahami siapa yang belajar di sini, supaya materi dan penawaran kami sesuai.
Menawarkan akses penuh kepada orang yang mengizinkan kami menghubunginya.
Kami menghitung kunjungan sendiri, tanpa layanan analitik lain. Kami tidak menjual data dan tidak memasang iklan.

# Yang bisa dilihat orang lain
Nama, level, dan poinmu tampil di peringkat. Kamu bisa menyembunyikannya di pengaturan.
Sertifikat bisa dibuka siapa saja yang memiliki kodenya.

# Cookie
Kami memakai cookie untuk menjaga kamu tetap masuk dan mengingat ukuran menu. Pilihan tema disimpan di browsermu. Asal kunjunganmu disimpan di browser selama 30 hari. Bila browsermu meminta tidak dilacak, kunjunganmu tidak dicatat.

# Menghapus data
Hubungi pengelola dari email yang terdaftar untuk meminta salinan atau penghapusan data.`,
    en: `# What we store
Your name, email, and a hashed password. If you sign in with Google, we receive your name, email, and profile photo.
Learning progress, exercise answers, points, badges, certificates, and orders.
Answers about yourself if you give them, such as occupation, field, age, city, and learning goal. You can leave all of them empty.
Your WhatsApp number, only if you allow us to contact you.
Notes by the owner about help you asked for.
IP address and browser type to keep your session secure.
Visits to this site, such as pages opened, where the visit came from, and the type of device. A visitor is a random code that changes every day, without an IP address. These records are deleted after 400 days.
For account holders, where the first visit came from and when the pricing page was last opened.
Security records, such as failed sign-ins, with part of the network address. Deleted after 90 days.

# How we use it
To save your progress, open the access you bought, and issue certificates.
To understand who learns here, so our lessons and offers fit.
To offer full access to people who allowed us to contact them.
We count visits ourselves, without another analytics service. We do not sell data and we do not show ads.

# What others can see
Your name, level, and points appear on the leaderboard. You can hide them in settings.
Anyone with a certificate code can open that certificate.

# Cookies
We use cookies to keep you signed in and to remember the size of the menu. Your theme choice stays in your browser. Where your visit came from stays in your browser for 30 days. If your browser asks not to be tracked, your visits are not recorded.

# Deleting your data
Contact the owner from your registered email to ask for a copy or for deletion.`,
  },
  terms: {
    id: `# Akun
Satu akun dipakai oleh satu orang. Jaga kerahasiaan kata sandimu.

# Akses penuh
Akses penuh dibayar sekali dan membuka semua kursus, latihan, dan studi kasus.
Akses aktif setelah pembayaran dikonfirmasi.

# Isi kursus
Materi hanya untuk belajar pribadi. Jangan menjual atau menyebarkannya kembali tanpa izin.
Materi dapat diperbarui atau diganti dari waktu ke waktu.

# Sertifikat
Sertifikat menyatakan bahwa kamu menyelesaikan kursus di ExcelHack Academy. Sertifikat ini bukan sertifikasi resmi dari Microsoft.

# Perilaku
Akun yang mencoba merusak layanan atau memanipulasi poin dapat ditutup.`,
    en: `# Account
One account is for one person. Keep your password private.

# Full access
Full access is paid once and opens every course, exercise, and case study.
It starts after the payment is confirmed.

# Course content
The material is for personal learning. Do not resell or share it without permission.
Content may be updated or replaced over time.

# Certificates
A certificate states that you finished a course at ExcelHack Academy. It is not an official Microsoft certification.

# Conduct
Accounts that try to damage the service or manipulate points may be closed.`,
  },
};
