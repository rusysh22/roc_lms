import { expect, test } from "@playwright/test";
import ExcelJS from "exceljs";
import { signUp, sql } from "./helpers";

const admin = async (page: import("@playwright/test").Page, name: string) => { const email = await signUp(page, name); await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]); return email; };
const sheetOf = async (bytes: Buffer, name: string, edit: (s: ExcelJS.Worksheet) => void) => {
  const w = new ExcelJS.Workbook();
  await w.xlsx.load(new Uint8Array(bytes).buffer);
  edit(w.getWorksheet(name)!);
  return { name: "data.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(await w.xlsx.writeBuffer()) };
};
const download = async (page: import("@playwright/test").Page, button: string) => {
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: button }).click()]);
  const parts: Buffer[] = [];
  for await (const p of await d.createReadStream()) parts.push(p as Buffer);
  return Buffer.concat(parts);
};

test("owner imports exercises and a course from the format, and sees problems before anything changes", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page, "Bukan Pemilik");
  expect((await page.request.get("/api/cms/export?kind=learners")).status()).toBe(404);
  await page.context().clearCookies();
  await admin(page, "Pemilik Berkas");
  const n = Date.now();
  const [soal, kursus] = [`impor-soal-${n}`, `impor-kursus-${n}`];
  await page.goto("/id/admin/data");
  const input = page.locator("input[type=file]");
  try {
    const bank = await sheetOf(await download(page, "Unduh format kosong"), "Soal", (s) => {
      const row = (s.getRow(2).values as string[]).slice(1);
      s.addRow([soal, "Soal dari berkas", ...row.slice(2)]);
      s.addRow(["Kode Salah", ...row.slice(1)]);
    });
    await input.setInputFiles(bank);
    await expect(page.getByText("Kode harus huruf kecil")).toBeVisible();
    // The check alone writes nothing.
    expect(await sql(`SELECT 1 FROM "Exercise" WHERE id = $1`, [soal])).toHaveLength(0);
    await page.getByRole("button", { name: "Impor 1 data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Impor", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Hasil impor" })).toBeVisible();
    expect(await sql(`SELECT status, data->'solution'->>'B5' AS key FROM "Exercise" WHERE id = $1`, [soal])).toEqual([{ status: "DRAFT", key: "=SUM(B2:B4)" }]);

    await page.getByRole("radio", { name: /Kursus/ }).click();
    const file = await download(page, "Unduh format kosong");
    const w = new ExcelJS.Workbook();
    await w.xlsx.load(new Uint8Array(file).buffer);
    for (const name of ["Kursus", "Pelajaran", "Isi", "Kuis"]) w.getWorksheet(name)!.eachRow((r, i) => { if (i > 1) r.getCell(1).value = kursus; });
    await input.setInputFiles({ name: "kursus.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from(await w.xlsx.writeBuffer()) });
    await page.getByRole("button", { name: "Impor 1 data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Impor", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Hasil impor" })).toBeVisible();
    await page.goto(`/id/admin/courses/${kursus}`);
    await expect(page.getByRole("heading", { name: "SUM untuk pemula" })).toBeVisible();
  } finally {
    await sql(`DELETE FROM "Exercise" WHERE id = $1`, [soal]);
    await sql(`DELETE FROM "Course" WHERE slug = $1`, [kursus]);
  }
});

test("owner opens access and settles an order through files", async ({ page, browser }) => {
  const learner = await (await browser.newContext()).newPage();
  const email = await signUp(learner, "Peserta Berkas");
  await admin(page, "Pemilik Akses");
  const [{ id }] = await sql(`SELECT id FROM "User" WHERE email = $1`, [email]);
  const order = `UJI${Date.now()}`;
  await sql(`INSERT INTO "Order" (id, "userId", amount) VALUES ($1, $2, 99000)`, [order, id]);
  const fill = (key: string, values: Record<string, string>) => (s: ExcelJS.Worksheet) => {
    const heads = (s.getRow(1).values as string[]).map((h) => String(h ?? "").replace(" *", ""));
    s.eachRow((r) => { if (r.getCell(1).value === key) for (const [k, v] of Object.entries(values)) r.getCell(heads.indexOf(k)).value = v; });
  };
  const run = async (kind: string, sheet: string, edit: (s: ExcelJS.Worksheet) => void) => {
    await page.goto("/id/admin/data");
    await page.getByRole("radio", { name: new RegExp(`^${kind}`) }).click();
    await page.locator("input[type=file]").setInputFiles(await sheetOf(await download(page, "Unduh semua data"), sheet, edit));
    await page.getByRole("button", { name: "Impor 1 data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Impor", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Hasil impor" })).toBeVisible();
  };
  await run("Peserta", "Peserta", fill(email, { akses: "ya", sampai: "2099-06-30", catatan: "Dari berkas" }));
  expect(await sql(`SELECT "ownerNote" AS note, "premiumAt" IS NOT NULL AS open, to_char("premiumUntil" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS until FROM "User" WHERE id = $1`, [id])).toEqual([{ note: "Dari berkas", open: true, until: "2099-06-30" }]);
  await run("Pesanan", "Pesanan", fill(order, { keputusan: "rejected" }));
  expect(await sql(`SELECT status FROM "Order" WHERE id = $1`, [order])).toEqual([{ status: "REJECTED" }]);
});

test("shortcuts and formulas stay locked without full access, and the keys are never sent", async ({ page }) => {
  const email = await signUp(page);
  const html = async (path: string) => (await page.request.get(path)).text();
  const before = await html("/id/shortcuts");
  await sql(`UPDATE "User" SET "premiumAt" = now() WHERE email = $1`, [email]);
  const after = await html("/id/shortcuts");
  const keys = (h: string) => (h.match(/keys\\?":\\?"/g) ?? []).length;
  expect(keys(before)).toBeGreaterThan(0);
  expect(keys(after)).toBeGreaterThan(keys(before));
});

test("owner opens a learner in detail and keeps a private note", async ({ page, browser }) => {
  const learner = await (await browser.newContext()).newPage();
  const email = await signUp(learner, "Rincian Uji");
  await admin(page, "Pemilik Rincian");
  await page.goto(`/id/admin/learners?q=${email}`);
  await page.getByRole("link", { name: "Buka detail: Rincian Uji" }).first().click();
  await page.getByLabel("Catatan pribadi").fill("Minta materi pajak.");
  await page.getByRole("button", { name: "Simpan catatan" }).click();
  await expect(page.locator("[data-toast=success]")).toContainText("Tersimpan");
  await page.goto("/id/admin/learners/market");
  await expect(page.getByRole("heading", { name: "Analisa pasar" })).toBeVisible();
});

test("a learner downloads their own data and nothing secret", async ({ page }) => {
  expect((await page.request.get("/api/me")).status()).toBe(401);
  const email = await signUp(page);
  const text = await (await page.request.get("/api/me")).text();
  expect(JSON.parse(text).profile.email).toBe(email);
  expect(text).not.toMatch(/password|token|ownerNote/i);
});
