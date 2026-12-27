import { expect, test } from "@playwright/test";
import { cell, signUp, sql, typeInto } from "./helpers";

const admin = async (page: import("@playwright/test").Page) => {
  const email = await signUp(page, "Pemilik Geser");
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]);
};

/** The discount exercise needs full access. */
const member = async (page: import("@playwright/test").Page) => {
  const email = await signUp(page);
  await sql(`UPDATE "User" SET "premiumAt" = now() WHERE email = $1`, [email]);
};

test("F4 locks the address and a bubble at the cell explains it", async ({ page }) => {
  await member(page);
  await page.goto("/id/practice/diskon-absolut");
  await cell(page, "C4").click();
  await page.keyboard.type("=B4*");
  await cell(page, "B1").click();
  const input = cell(page, "C4").locator("input");
  const bubble = page.locator("[data-tell]");
  for (const [text, words] of [["=B4*$B$1", "terkunci penuh"], ["=B4*B$1", "hanya terkunci barisnya"], ["=B4*$B1", "hanya terkunci kolomnya"], ["=B4*B1", "tidak terkunci"], ["=B4*$B$1", "terkunci penuh"]]) {
    await page.keyboard.press("F4");
    await expect(input).toHaveValue(text);
    await expect(bubble).toContainText(words);
  }
  // The bubble sits next to the cell, not on it.
  const [a, b] = [(await bubble.boundingBox())!, (await cell(page, "C4").boundingBox())!];
  expect(a.x >= b.x + b.width || a.y >= b.y + b.height || a.y + a.height <= b.y).toBe(true);
  await page.keyboard.press("Enter");
  await expect(cell(page, "C4")).toHaveText("Rp67.500");
  await cell(page, "C4").click();
  await cell(page, "C7").click({ modifiers: ["Shift"] });
  await page.keyboard.press("Control+d");
  await expect(cell(page, "C7")).toHaveText("Rp133.500");
  await expect(bubble).toContainText("Isi ke bawah");
  await page.keyboard.press("Control+z");
  await expect(cell(page, "C7")).toHaveText("");
  await page.keyboard.press("Control+y");
  await expect(cell(page, "C7")).toHaveText("Rp133.500");
  await page.getByRole("button", { name: "Tombol pintas Excel" }).click();
  await expect(page.getByRole("dialog").getByText("Kunci alamat sel")).toBeVisible();
});

test("AutoSum, Ctrl Enter, and Ctrl arrows work like in Excel", async ({ page }) => {
  await page.goto("/id/practice/sum-toko-kelontong");
  await cell(page, "B6").click();
  await page.keyboard.press("Alt+=");
  await expect(cell(page, "B6").locator("input")).toHaveValue("=SUM(B2:B5)");
  await page.keyboard.press("Enter");
  await expect(cell(page, "B6")).toHaveText("Rp66.000.000");
  await cell(page, "D2").click();
  await cell(page, "E3").click({ modifiers: ["Shift"] });
  await page.keyboard.type("=$B$2");
  await page.keyboard.press("Control+Enter");
  await expect(cell(page, "E3")).not.toHaveText("");
  // One undo takes back one entry, and Escape saves nothing.
  await page.keyboard.press("Control+z");
  await expect(cell(page, "E3")).toHaveText("");
  await typeInto(page, "E3", "7");
  await page.keyboard.press("Control+z");
  await expect(cell(page, "E3")).toHaveText("");
  await cell(page, "E3").click();
  await page.keyboard.type("9");
  await page.keyboard.press("Escape");
  await expect(cell(page, "E3")).toHaveText("");
  await cell(page, "B2").click();
  await page.keyboard.press("Control+ArrowDown");
  await expect(cell(page, "B6")).toHaveAttribute("aria-selected", "true");
});

test("Ctrl Shift arrows select a range, also inside a formula, and Ctrl Enter checks", async ({ page }) => {
  await page.goto("/id/practice/sum-toko-kelontong");
  await cell(page, "B2").click();
  await page.keyboard.press("Control+Shift+ArrowDown");
  for (const id of ["B2", "B3", "B5"]) await expect(cell(page, id)).toHaveAttribute("aria-selected", "true");
  await expect(cell(page, "B6")).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Control+Shift+ArrowLeft");
  await expect(cell(page, "A5")).toHaveAttribute("aria-selected", "true");

  await cell(page, "B6").click();
  await page.keyboard.type("=SUM(");
  const input = cell(page, "B6").locator("input");
  await cell(page, "B2").click();
  await page.keyboard.press("Control+Shift+ArrowDown");
  await expect(input).toHaveValue("=SUM(B2:B5");
  // The first press saves the entry, the second one checks it.
  await page.keyboard.type(")");
  await page.keyboard.press("Control+Enter");
  await expect(cell(page, "B6")).toHaveText("Rp66.000.000");
  await expect(page.getByText("Benar", { exact: true })).toHaveCount(0);
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("feedback")).toContainText("Benar");
});

test("a locked cell answers in red, the same address twice has two outlines", async ({ page }) => {
  await member(page);
  await page.goto("/en/practice/diskon-absolut");
  await cell(page, "B4").click();
  await page.keyboard.type("5");
  await expect(page.locator("[data-refused]")).toContainText("cannot be changed");
  await expect(page.getByRole("alert").filter({ hasText: "This cell is locked" })).toBeVisible();
  await cell(page, "C4").click();
  await expect(page.locator("[data-refused]")).toHaveCount(0);
  const colour = (id: string) => cell(page, id).evaluate((el) => getComputedStyle(el).backgroundColor);
  const waiting = await colour("C6");
  await cell(page, "C6").click({ modifiers: ["Shift"] });
  expect(await colour("C6")).not.toBe(waiting);
  await cell(page, "C4").click();
  await page.keyboard.type("=B4+B4");
  const lines = cell(page, "B4").locator("[data-ref]");
  // One outline, split into the colour of each address.
  await expect(lines).toHaveCount(1);
  await expect(lines).toHaveAttribute("data-ref", "0 1");
  const bands = await lines.evaluate((el) => new Set(getComputedStyle(el).backgroundImage.match(/(?:color|rgba?)\([^)]*\)/g)).size);
  expect(bands).toBe(2);
  await expect(cell(page, "B4")).toContainText("2x");
});

test("changing the language in an exercise keeps the answers", async ({ page }) => {
  await member(page);
  await page.goto("/id/practice/diskon-absolut");
  await typeInto(page, "C4", "=B4*$B$1");
  await cell(page, "C5").click();
  await page.keyboard.type("=B5*2");
  await page.locator("section").getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/practice\/diskon-absolut/);
  await expect(page.getByRole("heading", { name: "One discount for all" })).toBeVisible();
  await expect(cell(page, "C4")).toHaveText("Rp67,500");
  await expect(cell(page, "C5")).toHaveText("Rp1,440,000");
});

test("the tutorial opens once, can be skipped, and can be replayed", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })).newPage();
  await signUp(page);
  await page.goto("/id/dashboard");
  const tour = page.getByRole("dialog", { name: "Tutorial" });
  await expect(tour).toContainText("ninja pemandumu");
  await tour.getByRole("button", { name: "Lanjut" }).click();
  await expect(tour).toContainText("Pelajaranmu berikutnya");
  await tour.getByRole("button", { name: "Lewati tutorial" }).click();
  await expect(tour).toBeHidden();
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await expect(tour).toBeHidden();
  await page.getByRole("button", { name: "Semua menu" }).first().click();
  await page.getByRole("button", { name: "Tutorial" }).click();
  await expect(tour).toBeVisible();
  for (let i = 0; i < 8 && await tour.isVisible(); i++) await page.keyboard.press("ArrowRight");
  await expect(tour).toBeHidden();
});

test("home works before a course is chosen, unknown addresses answer 404", async ({ page }) => {
  await signUp(page);
  await page.goto("/id/dashboard");
  await expect(page.getByRole("heading", { name: "Halo, Tari" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jalur belajarmu" })).toBeVisible();
  await expect(page.locator("[aria-current=step]")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Penawaran" })).toContainText("Buka semua jurus");
  await page.getByRole("button", { name: "Sapa ninja" }).click();
  await expect(page.getByText(/poin lagi ke level/).filter({ visible: true }).first()).toBeVisible();
  expect((await page.request.get("/.well-known/appspecific/com.chrome.devtools.json")).status()).toBe(404);
});

test("owner drags lessons into another order and messages never cover Save", async ({ page }) => {
  await admin(page);
  const name = `Kursus Geser ${Date.now()}`;
  await page.goto("/id/admin/courses");
  await expect(page.getByLabel("Kursus baru")).toHaveAttribute("placeholder", /^Contoh:/);
  await page.getByLabel("Kursus baru").fill(name);
  await page.getByRole("button", { name: "Buat", exact: true }).click();
  await expect(page).toHaveURL(/courses\/kursus-geser/);
  for (const title of ["Satu", "Dua", "Tiga"]) {
    await page.getByRole("button", { name: "Bacaan" }).click();
    await page.getByLabel("Judul pelajaran").fill(title);
  }
  await page.getByRole("button", { name: "Tiga", exact: true }).click();
  const rows = page.locator("ol ol > li");
  await expect(rows).toHaveText([/Satu/, /Dua/, /Tiga/]);
  const grip = (await rows.nth(0).locator("[data-grip]").boundingBox())!;
  const last = (await rows.nth(2).boundingBox())!;
  await page.mouse.move(grip.x + 20, grip.y + 20);
  await page.mouse.down();
  await page.mouse.move(grip.x + 20, last.y + last.height - 4, { steps: 8 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect(rows).toHaveText([/Dua/, /Tiga/, /Satu/]);
  const save = page.getByRole("button", { name: "Simpan", exact: true });
  await save.click();
  const toast = page.locator("[data-toast=success]");
  await expect(toast).toBeVisible();
  const [a, b] = [(await toast.boundingBox())!, (await save.boundingBox())!];
  expect(a.y).toBeGreaterThanOrEqual(b.y + b.height);
  await page.reload();
  await expect(rows).toHaveText([/Dua/, /Tiga/, /Satu/]);
  await sql(`UPDATE "Course" SET status = 'DELETED' WHERE slug LIKE 'kursus-geser-%'`);
});
