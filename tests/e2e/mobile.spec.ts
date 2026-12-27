import { expect, test } from "@playwright/test";
import { cell, checkButton, signUp, sql } from "./helpers";

test("mobile: solve with taps and symbol keys", async ({ page }) => {
  await page.goto("/id/practice/sum-toko-kelontong");
  await page.getByRole("tab", { name: "Lembar" }).click();
  await cell(page, "B6").tap();
  const keys = page.getByRole("group", { name: "Simbol rumus" });
  await keys.getByText("SUM").tap();
  await cell(page, "B2").tap();
  await keys.getByText(":", { exact: true }).tap();
  await cell(page, "B5").tap();
  await page.getByRole("button", { name: "Simpan isi sel" }).tap();
  await expect(cell(page, "B6")).toHaveText("Rp66.000.000");
  await checkButton(page).tap();
  await expect(page.getByTestId("feedback")).toContainText("Benar");
});

for (const [part, paths] of Object.entries({
  public: ["", "/courses", "/courses/excel-dari-nol", "/practice", "/practice/kasus-rekap-kafe", "/practice/kasus-slip-gaji", "/functions", "/functions/sumifs", "/leaderboard"],
  learner: ["/pricing", "/welcome", "/progress", "/settings", "/learn/excel-dari-nol/sel-dan-alamat", "/dashboard", "/cases", "/cases/kafe-senja", "/privacy", "/terms"],
  owner: ["/admin", "/admin/orders", "/admin/orders/new", "/admin/courses", "/admin/courses/excel-dari-nol", "/admin/cases", "/admin/cases/kafe-senja", "/admin/exercises", "/admin/exercises/if-lulus", "/admin/learners", "/admin/learners/new", "/admin/settings"],
})) test(`mobile: no ${part} page scrolls sideways`, async ({ page }) => {
  const email = await signUp(page);
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of paths) {
    await page.goto(`/id${path}`, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    // Content cut off at the edge does not scroll, so cards are measured too.
    expect(await page.evaluate(() => [...document.querySelectorAll("main .panel")].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).length), path).toBe(0);
  }
});
