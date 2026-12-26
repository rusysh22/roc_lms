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
    await page.getByLabel("Harga", { exact: false }).first().fill("123000");
    await page.getByLabel("Nomor WhatsApp").fill("0812 3456 7890");
    await save();
    await expect(page.getByLabel("Nomor WhatsApp")).toHaveValue("6281234567890");
    await guest.goto("/id/pricing");
    await expect(guest.getByText("Rp123.000")).toBeVisible();
  } finally {
    await page.getByLabel("Harga", { exact: false }).first().fill("99000");
    await page.getByLabel("Nomor WhatsApp").fill("");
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
