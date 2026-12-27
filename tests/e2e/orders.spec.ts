import { expect, test, type Page } from "@playwright/test";
import { acceptOrder, signUp, sql } from "./helpers";

const buy = async (page: Page) => { await page.goto("/id/pricing"); await page.getByRole("button", { name: "Beli akses penuh" }).click(); await expect(page).toHaveURL(/orders\/EH/); return page.url().split("/").pop()!; };
const owner = async (page: Page, name: string) => sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(page, name)]);
const history = async (id: string) => (await sql(`SELECT kind FROM "OrderEvent" WHERE "orderId" = $1 ORDER BY at`, [id])).map((r) => r.kind);

test("an order makes an invoice at once, and only its buyer and the owner can open it", async ({ page, browser }) => {
  const email = await signUp(page, "Pembeli Invoice");
  const code = await buy(page);
  const no = (await page.getByRole("article").getByText(/^INV\/\d{4}\/\d{2}\/\d{5}$/).innerText()).trim();
  const url = `/api/orders/${code}/invoice?locale=id`;
  const pdf = await page.request.get(url);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  // The test server has no SMTP, so the history must say honestly that no email left.
  await expect.poll(() => history(code)).toEqual(["created", "unmailed"]);
  await page.reload();
  await expect(page.getByText("Invoice dikirim ke")).toHaveCount(0);

  const other = await (await browser.newContext()).newPage();
  expect((await other.request.get(url)).status()).toBe(404);
  await owner(other, "Pemilik Invoice");
  expect((await other.request.get(url)).status()).toBe(200);
  await other.goto("/id/admin/orders");
  await other.getByRole("searchbox").fill(no);
  await expect(other.getByRole("row", { name: new RegExp(email) })).toBeVisible();
  await other.getByRole("link", { name: `Buka pesanan: ${no}` }).click();
  await expect(other.getByText("Pesanan dibuat peserta")).toBeVisible();
  await expect(other.getByText("Email belum terkirim")).toBeVisible();
  await acceptOrder(other, code);
  await expect(other.getByRole("article").getByText(/Lunas pada .*, Transfer bank/)).toBeVisible();
  expect(await sql(`SELECT method, status FROM "Order" WHERE id = $1`, [code])).toEqual([{ method: "transfer", status: "PAID" }]);
});

test("a rejected order tells the buyer why", async ({ page, browser }) => {
  await signUp(page, "Pembeli Ditolak");
  const code = await buy(page);
  const admin = await (await browser.newContext()).newPage();
  await owner(admin, "Pemilik Tolak");
  await admin.goto(`/id/admin/orders/${code}`);
  await admin.getByRole("button", { name: "Tolak pesanan" }).click();
  const box = admin.getByRole("dialog");
  await box.getByRole("textbox").fill("Jumlah transfer kurang.");
  await box.getByText("Kirim email ke pembeli").click();
  await box.getByRole("button", { name: "Tolak pesanan" }).click();
  await expect(admin.locator("[data-toast=success]")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Jumlah transfer kurang.")).toBeVisible();
  // Email was switched off for this decision.
  expect((await history(code)).slice(-1)).toEqual(["rejected"]);
  expect(await sql(`SELECT "premiumAt" FROM "User" u JOIN "Order" o ON o."userId" = u.id WHERE o.id = $1`, [code])).toEqual([{ premiumAt: null }]);
});

test("the owner writes down a paid order by hand", async ({ page, browser }) => {
  const learner = await (await browser.newContext()).newPage();
  const email = await signUp(learner, "Pembeli Chat");
  await owner(page, "Pemilik Catat");
  await page.goto("/id/admin/orders/new");
  await page.getByRole("button", { name: "Buat pesanan dan invoice" }).click();
  await expect(page.locator("[data-toast=error]")).toContainText("Pilih peserta dulu");
  await page.getByLabel("Peserta").fill(email);
  await page.getByRole("button", { name: new RegExp(email) }).click();
  await page.getByLabel("Jumlah", { exact: false }).first().fill("150000");
  await page.getByRole("button", { name: "Tahunan" }).click();
  await page.getByRole("button", { name: "Sudah dibayar" }).click();
  await page.getByLabel("Catatan pribadi").fill("Bayar lewat chat.");
  await page.getByRole("button", { name: "Buat pesanan dan invoice" }).click();
  await expect(page).toHaveURL(/admin\/orders\/EH/);
  await expect(page.getByText("Pembayaran diterima").first()).toBeVisible();
  const [row] = await sql(`SELECT o.amount, o.period, o.status, o.note, extract(day FROM u."premiumUntil" - now())::int AS days FROM "Order" o JOIN "User" u ON u.id = o."userId" WHERE u.email = $1`, [email]);
  expect(row).toMatchObject({ amount: 150000, period: "yearly", status: "PAID", note: "Bayar lewat chat." });
  expect(row.days).toBeGreaterThan(360);
  await learner.goto("/id/settings#access");
  await expect(learner.getByText("Rp150.000")).toBeVisible();
});
