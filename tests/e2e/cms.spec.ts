import { expect, test } from "@playwright/test";
import { cell, signUp, sql, typeInto } from "./helpers";

test("owner builds an exercise and a course, learners see them, then they are removed", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now();
  const [soal, kursus] = [`Soal Uji ${stamp}`, `Kursus Uji ${stamp}`];
  const email = await signUp(page, "Pemilik Uji");
  for (const path of ["", "/orders", "/courses", "/cases", "/exercises", "/learners", "/settings", "/courses/excel-dari-nol", "/exercises/if-lulus"]) {
    await page.goto(`/id/admin${path}`);
    await expect(page.getByText("Halaman tidak ditemukan"), path).toBeVisible();
  }
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
  const agree = (name: string) => page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
  const live = page.getByRole("switch", { name: "Tayang" });

  await page.goto("/id/admin/exercises");
  await page.getByLabel("Soal baru").fill(soal);
  await page.getByRole("button", { name: "Buat", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`exercises/soal-uji-${stamp}`));
  await page.getByLabel("Cerita singkat").fill("Hitung total dua angka.");
  await page.getByLabel("Yang harus dikerjakan").fill("Isi `A3` dengan totalnya.");
  await typeInto(page, "A1", "10");
  await typeInto(page, "A2", "20");
  await expect(page.getByText("Isi kunci jawaban minimal satu sel.")).toBeVisible();
  await page.getByRole("button", { name: "2. Kunci jawaban" }).click();
  await typeInto(page, "A3", "30");
  await expect(page.getByText(/harus berupa rumus/)).toBeVisible();
  await page.getByRole("button", { name: "Tambah petunjuk" }).click();
  await page.getByLabel("1", { exact: true }).fill("Pakai SUM.");
  await live.click();
  await expect(page.getByText("Soal belum lolos pemeriksaan.")).toBeVisible();
  await typeInto(page, "A3", "=SUM(A1:A2)");
  await expect(cell(page, "A3")).toHaveText("30");
  await expect(page.getByText("Soal siap diterbitkan")).toBeVisible();
  await live.click();
  await expect(page.locator("[data-toast=success]")).toContainText("sekarang tayang");
  await expect(live).toBeChecked();

  await page.goto("/id/admin/courses");
  await page.getByLabel("Kursus baru").fill(kursus);
  await page.getByRole("button", { name: "Buat", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`courses/kursus-uji-${stamp}`));
  await live.click();
  await expect(page.getByText("Isi minimal satu pelajaran sebelum terbit.")).toBeVisible();
  await page.getByRole("button", { name: "Bacaan" }).click();
  await page.getByLabel("Judul pelajaran").fill("Pembuka");
  await page.getByLabel("Teks", { exact: true }).fill("Halo dari CMS.");
  await page.getByRole("button", { name: "Latihan", exact: true }).click();
  await page.getByRole("button", { name: /^Pilih soal/ }).click();
  await page.getByRole("combobox", { name: /Pilih soal/ }).fill(String(stamp));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: `Pilih soal ${soal}` })).toBeVisible();
  await live.click();
  await expect(page.locator("[data-toast=success]")).toContainText("sekarang tayang");
  await expect(page.getByText("Belum disimpan")).toBeHidden();
  // Leaving with unsaved work asks first, in our own window.
  await page.getByLabel("Ringkasan satu kalimat").fill("Uji");
  await page.getByRole("link", { name: "Kembali", exact: true }).click();
  await agree("Batal");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Belum disimpan")).toBeHidden();

  const guest = await (await browser.newContext()).newPage();
  await signUp(guest);
  await guest.goto(`/id/courses/kursus-uji-${stamp}`);
  await guest.getByRole("link", { name: "Mulai", exact: true }).click();
  await expect(guest.getByText("Halo dari CMS.")).toBeVisible();
  await guest.getByRole("button", { name: "Lewati dan lanjut" }).click();
  await typeInto(guest, "A3", "=A1+A2");
  await guest.getByRole("button", { name: "Periksa jawaban" }).click();
  // SUM is suggested, not forced.
  await expect(guest.getByTestId("feedback")).toContainText("Benar");

  // An exercise in a live course cannot disappear.
  await page.goto(`/id/admin/exercises/soal-uji-${stamp}`);
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await agree("Hapus");
  await expect(page.getByText(`Soal ini masih dipakai di ${kursus}.`)).toBeVisible();
  await page.goto(`/id/admin/courses/kursus-uji-${stamp}`);
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await agree("Hapus");
  await expect(page).toHaveURL(/admin\/courses$/);
  await page.goto(`/id/admin/exercises/soal-uji-${stamp}`);
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await agree("Hapus");
  await expect(page).toHaveURL(/admin\/exercises$/);
  await guest.goto(`/id/courses/kursus-uji-${stamp}`);
  await expect(guest.getByText("Halaman tidak ditemukan")).toBeVisible();
});

test("owner changes the price, payment details, and a learner's access", async ({ page, browser }) => {
  const email = await signUp(page, "Pemilik Harga");
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
  await page.goto("/id/admin/settings");
  const save = async () => {
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.locator("[data-toast=success]")).toContainText("Tersimpan");
  };
  const guest = await (await browser.newContext()).newPage();
  const learner = await signUp(guest);
  try {
    await page.getByRole("textbox", { name: /^Harga/ }).first().fill("123000");
    await page.getByLabel("Nomor WhatsApp").fill("0812 3456 7890");
    await page.getByRole("button", { name: "Tambah promo" }).click();
    await page.getByLabel("Judul promo").fill("Kelas Sabtu Uji");
    await page.getByLabel("Tulisan tombol").fill("Ikut kelas");
    await page.getByLabel("Tautan tombol").fill("javascript:void(0)");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.locator("[data-toast=error]")).toContainText("Tautan promo");
    await page.getByLabel("Tautan tombol").fill("/cases");
    await save();
    await expect(page.getByLabel("Nomor WhatsApp")).toHaveValue("6281234567890");
    await guest.goto("/id/pricing");
    await expect(guest.getByText("Rp123.000")).toBeVisible();
    await guest.goto("/id/dashboard");
    await expect(guest.getByRole("region", { name: "Penawaran" })).toContainText("Kelas Sabtu Uji");
    await expect(guest.getByRole("link", { name: "Ikut kelas" })).toHaveAttribute("href", "/id/cases");
  } finally {
    await page.getByRole("textbox", { name: /^Harga/ }).first().fill("99000");
    await page.getByLabel("Nomor WhatsApp").fill("");
    await page.getByRole("button", { name: /^Hapus: Promo/ }).click();
    await save();
  }
  await page.goto(`/id/admin/learners?q=${learner}`);
  const access = page.getByRole("switch", { name: "Akses penuh" });
  await access.click();
  await expect(access).toBeChecked();
  await guest.goto("/id/learn/logika-dan-pencarian");
  await expect(guest).not.toHaveURL(/pricing/);
  await access.click();
  await page.getByRole("dialog").getByRole("button", { name: "Cabut akses" }).click();
  await expect(access).not.toBeChecked();
});

test("owner filters, sorts, pages through, and bulk edits many learners", async ({ page }) => {
  const email = await signUp(page, "Pemilik Daftar");
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
  const tag = `massal${Date.now()}`;
  // 30 learners: 10 with access, points 0 to 29, the first five active today, the next five 40 days ago.
  await sql(`INSERT INTO "User" (id, name, email, "emailVerified", "updatedAt", "premiumAt") SELECT $1 || n, 'Peserta ' || lpad(n::text, 2, '0'), $1 || n || '@example.test', true, now(), CASE WHEN n <= 10 THEN timestamptz '2026-01-01' END FROM generate_series(1, 30) n`, [tag]);
  await sql(`INSERT INTO "PointEntry" ("userId", "sourceKey", points) SELECT $1 || n, 'seed', n - 1 FROM generate_series(1, 30) n`, [tag]);
  await sql(`INSERT INTO "ActivityDay" ("userId", day) SELECT $1 || n, to_char((now() AT TIME ZONE 'Asia/Jakarta') - CASE WHEN n <= 5 THEN interval '0' ELSE interval '40 days' END, 'YYYY-MM-DD') FROM generate_series(1, 10) n`, [tag]);
  const rows = page.locator("tbody tr");
  const status = page.getByRole("group", { name: "Status" });
  try {
    await page.goto("/id/admin/learners");
    await page.getByRole("searchbox", { name: "Cari nama atau email" }).fill(tag);
    await expect(page.getByText("1 sampai 25 dari 30 peserta")).toBeVisible();
    await expect(status.getByRole("button", { name: "Gratis" })).toContainText("20");
    await page.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(rows).toHaveCount(5);

    await page.getByRole("button", { name: "Poin", exact: true }).click();
    await expect(rows.first()).toContainText("Peserta 30");
    await page.getByRole("button", { name: "Poin", exact: true }).click();
    await expect(rows.first()).toContainText("Peserta 01");
    await expect(page.getByRole("columnheader", { name: "Poin" })).toHaveAttribute("aria-sort", "ascending");

    await page.getByRole("button", { name: /^Keaktifan/ }).click();
    await page.getByRole("option", { name: "Tidak aktif 30 hari" }).click();
    await expect(rows).toHaveCount(5);
    await page.reload();
    await expect(rows).toHaveCount(5);
    await page.getByRole("button", { name: /^Keaktifan/ }).click();
    await page.getByRole("option", { name: "Semua keaktifan" }).click();

    // Ticking the page offers everyone who matches, also on the next page.
    await expect(rows).toHaveCount(25);
    await page.getByRole("checkbox", { name: "Pilih semua di halaman ini" }).check();
    await page.getByRole("button", { name: "Pilih semua 30 peserta" }).click();
    const bulk = page.getByRole("region", { name: "Aksi untuk peserta terpilih" });
    await bulk.getByRole("button", { name: "Buka akses" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Buka akses" }).click();
    await expect(page.locator("[data-toast=success]")).toContainText("Akses 20 peserta dibuka");
    await expect(bulk).toBeHidden();
    const [kept] = await sql(`SELECT count(*)::int n FROM "User" WHERE id LIKE $1 || '%' AND "premiumAt" = timestamptz '2026-01-01'`, [tag]);
    expect(kept.n).toBe(10);

    await page.getByRole("checkbox", { name: "Pilih Peserta 01" }).check();
    await page.getByRole("checkbox", { name: "Pilih Peserta 02" }).check();
    await bulk.getByRole("button", { name: "Cabut akses" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cabut akses" }).click();
    await expect(status.getByRole("button", { name: "Gratis" })).toContainText("2");
    await status.getByRole("button", { name: "Gratis" }).click();
    await expect(rows).toHaveCount(2);
  } finally {
    await sql(`DELETE FROM "User" WHERE id LIKE $1 || '%'`, [tag]);
  }
});
