import { expect, test } from "@playwright/test";
import { baseCourses as courses } from "../../src/content/courses";
import { baseExercises } from "../../src/content/exercises";
import { caseExercises } from "../../src/content/cases";
import { lessonKey, lessonsOf } from "../../src/content/types";
import { cell, checkButton, signUp, sql, typeInto } from "./helpers";

test("guest solves an exercise and gets precise feedback", async ({ page }) => {
  await page.goto("/id/practice/sum-toko-kelontong");
  await typeInto(page, "B6", "66000000");
  await checkButton(page).click();
  await expect(page.getByTestId("feedback")).toContainText("salah saat data diubah");
  await typeInto(page, "B6", "=SUM(B2:B4)");
  await checkButton(page).click();
  await expect(page.getByTestId("feedback")).toContainText("Rp45.500.000");
  await typeInto(page, "B6", "=sum(b2:b5");
  await expect(cell(page, "B6")).toHaveText("Rp66.000.000");
  await checkButton(page).click();
  await expect(page.getByTestId("feedback")).toContainText("Benar");
  await expect(page.getByRole("link", { name: "Daftar gratis" })).toBeVisible();
});

test("learner goes from sign-up to points", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: /Excel dari Nol/ }).click();
  await expect(page).toHaveURL(/learn\/excel-dari-nol\/sel-dan-alamat/);
  await page.getByRole("button", { name: "Lewati dan lanjut" }).click();
  await expect(page).toHaveURL(/rumus-pertama/);
  // The quiz is still closed, so its address leads back here.
  await page.goto("/id/learn/excel-dari-nol/kuis-dasar");
  await expect(page).toHaveURL(/rumus-pertama/);
  await page.getByRole("button", { name: "Lewati dan lanjut" }).click();
  await expect(page).toHaveURL(/latihan-total-belanja/);

  await typeInto(page, "D2", "=B2*C2");
  await cell(page, "D2").click();
  await page.locator("[data-handle]").dragTo(cell(page, "D4"));
  await expect(cell(page, "D4")).toHaveText("Rp84.000");
  await checkButton(page).click();
  await expect(page.getByTestId("reward")).toContainText("+10 poin");
  await expect(page.getByTestId("reward")).toContainText("Rumus pertama");
  await page.getByRole("link", { name: "Pelajaran berikutnya" }).click();

  await page.getByText("7C", { exact: true }).click();
  await page.getByText("14", { exact: true }).click();
  await page.getByText("Teks B2*C2").click();
  await page.getByRole("button", { name: "Periksa jawaban" }).click();
  await expect(page.getByText("Masih ada yang keliru")).toBeVisible();
  await page.getByText("C7", { exact: true }).click();
  await page.getByRole("button", { name: "Periksa jawaban" }).click();
  await expect(page.getByTestId("reward")).toContainText("+10 poin");

  await page.goto("/id/dashboard");
  // 5 + 5 readings, 10 practice, 10 quiz, 5 for the first activity today.
  await expect(page.getByText("35 poin").filter({ visible: true }).first()).toBeVisible();
  await page.goto("/id/leaderboard");
  await expect(page.getByText("(Kamu)").or(page.getByText("Belum ada"))).toBeVisible();
  // Module two needs full access.
  await page.goto("/id/learn/excel-dari-nol/mengenal-sum");
  await expect(page).toHaveURL(/pricing/);
});

test("repeat and parallel submits award points once, hints lower the reward", async ({ page }) => {
  const email = await signUp(page);
  await page.goto("/id/practice/if-lulus");
  await page.getByRole("button", { name: /Buka petunjuk/ }).click();
  await expect(page.getByText("punya tiga bagian")).toBeVisible();
  await expect(page.getByText("Solusi terbuka setelah 3 percobaan")).toBeVisible();
  await typeInto(page, "C2", '=IF(B2>=75,"Lulus","Remedial")');
  await cell(page, "C2").click();
  await page.keyboard.press("Control+c");
  await cell(page, "C3").click();
  await cell(page, "C5").click({ modifiers: ["Shift"] });
  await page.keyboard.press("Control+v");
  await expect(cell(page, "C5")).toHaveText("Remedial");
  await checkButton(page).click();
  await expect(page.getByTestId("reward")).toContainText("+13 poin");
  await page.reload();
  await expect(cell(page, "C5")).toHaveText("Remedial");
  await checkButton(page).click();
  await expect(page.getByTestId("feedback")).toContainText("poinnya tidak bertambah");
  // Two tabs submit another exercise at the same moment.
  const tabs = [page, await page.context().newPage()];
  for (const tab of tabs) {
    await tab.goto("/id/practice/round-pajak");
    for (const r of [2, 3, 4]) await typeInto(tab, `B${r}`, `=ROUND(A${r}*11%,0)`);
  }
  await Promise.all(tabs.map((tab) => checkButton(tab).click()));
  for (const tab of tabs) await expect(tab.getByTestId("feedback")).toContainText("Benar");
  const rows = await sql(`SELECT SUM(points)::int n FROM "PointEntry" p JOIN "User" u ON u.id = p."userId" WHERE email = $1`, [email]);
  expect(rows[0].n).toBe(23);
});

test("solution opens after three tries and costs the points", async ({ page }) => {
  await signUp(page);
  await page.goto("/id/practice/average-nilai");
  for (let i = 0; i < 3; i++) {
    await typeInto(page, "B8", `${i + 1}`);
    await checkButton(page).click();
    await expect(page.getByTestId("feedback")).toContainText("Belum tepat");
  }
  await page.getByRole("button", { name: /Lihat solusi/ }).click();
  await expect(cell(page, "B8")).toHaveText("78,75");
  await checkButton(page).click();
  await expect(page.getByTestId("feedback")).toContainText("Benar");
  await page.goto("/id/progress");
  await expect(page.locator("dd").first()).toHaveText("5");
});

test("order, admin confirmation, full course, certificate", async ({ page, browser }) => {
  const email = await signUp(page, "Bagas Wirawan");
  await page.goto("/id/admin");
  await expect(page.getByText("Halaman tidak ditemukan")).toBeVisible();
  await page.goto("/id/pricing");
  await page.getByRole("button", { name: "Beli akses penuh" }).click();
  await expect(page).toHaveURL(/orders\/EH/);
  const code = page.url().split("/").pop()!;
  await page.goto("/id/pricing");
  await page.getByRole("button", { name: "Beli akses penuh" }).click();
  await expect(page).toHaveURL(new RegExp(code));

  const other = await browser.newContext();
  const admin = await other.newPage();
  const adminEmail = await signUp(admin, "Admin Uji");
  await admin.goto(`/id/orders/${code}`);
  await expect(admin.getByText("Halaman tidak ditemukan")).toBeVisible();
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [adminEmail]);
  await admin.goto("/id/admin/orders");
  await admin.locator("li", { hasText: code }).getByRole("button", { name: "Konfirmasi" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Konfirmasi" }).click();
  await expect(admin.locator("li", { hasText: code }).getByText(/Pembayaran diterima/)).toBeVisible();
  await other.close();
  await page.reload();
  await expect(page.getByText("Pembayaran diterima")).toBeVisible();

  // Fast forward: everything except the last lesson is already finished.
  const course = courses[2];
  const [{ id }] = await sql(`SELECT id FROM "User" WHERE email = $1`, [email]);
  const lessons = lessonsOf(course).map((x) => x.lesson);
  for (const l of lessons.slice(0, -1)) {
    if (l.type === "practice")
      await sql(`INSERT INTO "PracticeProgress" ("userId", "exerciseId", "solvedAt", "updatedAt") VALUES ($1, $2, now(), now())`, [id, l.exercise]);
    else await sql(`INSERT INTO "LessonProgress" ("userId", "lessonKey") VALUES ($1, $2)`, [id, lessonKey(course.slug, l.slug)]);
  }
  await page.goto(`/id/learn/${course.slug}`);
  await expect(page).toHaveURL(/proyek-pelanggan/);
  const ex = baseExercises.find((e) => e.id === "kasus-data-pelanggan")!;
  for (const [target, formula] of Object.entries(ex.solution)) await typeInto(page, target, formula);
  await checkButton(page).click();
  // 50 case, 5 daily, 100 course.
  await expect(page.getByTestId("reward")).toContainText("+155 poin");
  await page.getByRole("link", { name: "Buka sertifikat" }).click();
  await expect(page.getByText("Bagas Wirawan").last()).toBeVisible();
  const guest = await (await browser.newContext()).newPage();
  await guest.goto(page.url());
  await expect(guest.getByText("Sertifikat ini asli")).toBeVisible();
});

test("password reset request, sign out, sign in, open redirect", async ({ page }) => {
  const email = await signUp(page);
  await page.goto("/id/settings");
  await page.getByRole("tab", { name: "Akun" }).click();
  await page.getByLabel("Nama tampilan").fill("Nama Baru");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Perubahan disimpan")).toBeVisible();
  await page.getByLabel("Kata sandi sekarang").fill("bukan-yang-ini");
  await page.getByLabel("Kata sandi baru").fill("sandi-baru-panjang");
  await page.getByRole("button", { name: "Ganti kata sandi" }).click();
  await expect(page.getByText("Kata sandi sekarang belum benar.")).toBeVisible();
  await page.getByLabel("Kata sandi sekarang").fill("rahasia-panjang");
  await page.getByRole("button", { name: "Ganti kata sandi" }).click();
  await expect(page.getByText(/^Kata sandi diganti/)).toBeVisible();
  await page.locator("summary[aria-label=Akun]").filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Keluar" }).first().click();
  await page.getByRole("dialog", { name: "Keluar dari akun ini?" }).getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/id$/);
  await page.goto("/id/sign-in?next=//evil.example");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Kata sandi/).fill("salah-sekali-ini");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "tidak cocok" })).toBeVisible();
  await page.getByLabel(/Kata sandi/).fill("sandi-baru-panjang");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/localhost.*\/id\/dashboard/);
});

test("case study: free first stage, then full access opens the rest", async ({ page }) => {
  const email = await signUp(page);
  await page.goto("/id/cases/kafe-senja");
  await page.getByRole("link", { name: "Mulai", exact: true }).click();
  await expect(page).toHaveURL(/learn\/kafe-senja\/omzet/);
  const solve = async (id: string) => {
    for (const [target, formula] of Object.entries(caseExercises.find((e) => e.id === id)!.solution)) await typeInto(page, target, formula);
    await checkButton(page).click();
    await expect(page.getByTestId("reward")).toContainText("poin");
  };
  await solve("kafe-senja-omzet");
  await page.goto("/id/learn/kafe-senja/laba");
  await expect(page).toHaveURL(/pricing/);
  await sql(`UPDATE "User" SET "premiumAt" = now() WHERE email = $1`, [email]);
  await page.goto("/id/learn/kafe-senja");
  await expect(page).toHaveURL(/learn\/kafe-senja\/laba/);
  await solve("kafe-senja-laba");
  await page.goto("/id/practice/kafe-senja-laba");
  await expect(page).toHaveURL(/cases\/kafe-senja/);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await page.goto("/id/pricing");
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("sidebar folds and the grid menu navigates", async ({ page }) => {
  await signUp(page);
  await page.goto("/id/courses");
  await page.getByRole("button", { name: "Kecilkan menu" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Lebarkan menu" })).toBeVisible();
  await page.getByRole("button", { name: "Semua menu" }).click();
  const menu = page.getByRole("dialog", { name: "Semua menu" });
  await menu.getByRole("link", { name: "Studi kasus" }).click();
  await expect(page).toHaveURL(/\/cases$/);
  await expect(menu).toBeHidden();
});

test("arrow keys leave a cell while typing and point at cells inside a formula", async ({ page }) => {
  await page.goto("/id/practice/hitung-belanja");
  await cell(page, "E2").click();
  await page.keyboard.type("7");
  await page.keyboard.press("ArrowRight");
  await expect(cell(page, "E2")).toHaveText("7");
  await expect(cell(page, "F2")).toHaveAttribute("aria-selected", "true");
  // "=" then arrows writes addresses, an operator starts the next one.
  await cell(page, "D2").click();
  await page.keyboard.type("=");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("*");
  await page.keyboard.press("ArrowLeft");
  await expect(cell(page, "D2").locator("input")).toHaveValue("=B2*C2");
  await page.keyboard.press("Enter");
  await expect(cell(page, "D2")).toHaveText("Rp240.000");
  // Shift widens a range.
  await cell(page, "E3").click();
  await page.keyboard.type("=SUM(");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(cell(page, "E3").locator("input")).toHaveValue("=SUM(B3:B4");
  // A finished formula is saved by the arrow, and after clicking into the text the caret moves instead.
  await page.keyboard.type(")");
  await page.keyboard.press("ArrowDown");
  await expect(cell(page, "E3")).toHaveText("26");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("F2");
  await page.keyboard.press("ArrowLeft");
  await expect(cell(page, "E3").locator("input")).toBeVisible();
});

test("a right answer opens a party that can be closed, then the next step pulses", async ({ page }) => {
  await signUp(page);
  await page.goto("/id/practice/sum-toko-kelontong");
  await typeInto(page, "B6", "=SUM(B2:B5)");
  await checkButton(page).click();
  const party = page.getByRole("dialog");
  await expect(party.getByTestId("reward")).toContainText("+15 poin");
  await expect(party.getByRole("link", { name: "Soal berikutnya" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(party).toBeHidden();
  await expect(page.getByRole("link", { name: "Soal berikutnya" })).toHaveClass(/anim-beat/);
});

test("ninja: change it, locked gear stays locked, card opens from the leaderboard", async ({ page }) => {
  const email = await signUp(page, "Kirana Uji");
  await page.goto("/id/settings");
  await page.getByRole("button", { name: "Alat" }).click();
  await expect(page.getByRole("radio", { name: "Terbuka di level 6" })).toBeDisabled();
  await page.getByRole("button", { name: "Topeng" }).click();
  await page.getByRole("radio", { name: "Topeng: Pilihan 5" }).click();
  await page.getByRole("button", { name: "Simpan ninja" }).click();
  await expect(page.locator("[data-toast=success]")).toContainText("Perubahan disimpan");
  await page.getByRole("tab", { name: "Akun" }).click();
  await page.getByRole("switch", { name: "Tampilkan saya di peringkat" }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect.poll(async () => (await sql(`SELECT "showOnLeaderboard" b FROM "User" WHERE email = $1`, [email]))[0].b).toBe(false);
  const [row] = await sql(`SELECT avatar FROM "User" WHERE email = $1`, [email]);
  expect(row.avatar).toMatch(/^plum\./);
  await page.getByRole("tab", { name: "Ninja" }).click();
  await page.getByRole("button", { name: "Kartu ninja" }).first().click();
  await expect(page.getByRole("dialog").getByText("Ninja Magang").first()).toBeVisible();
});

test("reading timer counts down and offers the next lesson when time is up", async ({ page }) => {
  await signUp(page);
  await page.clock.install();
  await page.goto("/id/learn/excel-dari-nol/sel-dan-alamat");
  await expect(page.getByRole("timer")).toContainText(/2:5|3:00/);
  await page.clock.runFor(181_000);
  await expect(page.getByRole("button", { name: "Selesai dan lanjut" })).toBeVisible();
});
