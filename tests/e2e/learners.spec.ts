import { expect, test, type Page } from "@playwright/test";
import { signUp, sql } from "./helpers";

const owner = async (page: Page, name: string) => sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(page, name)]);
const signIn = async (page: Page, email: string, password: string) => {
  await page.setExtraHTTPHeaders({ "x-test-ip": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  await page.goto("/id/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Kata sandi/).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/welcome|dashboard/);
};

test("owner makes an account with a password and full access until a date", async ({ page, browser }) => {
  await owner(page, "Pemilik Akun");
  const email = `Baru${Date.now()}@example.test`;
  await page.goto("/id/admin/learners");
  await page.getByRole("link", { name: "Tambah peserta" }).click();
  await page.getByLabel("Nama", { exact: true }).fill("Rina Lestari");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Kata sandi" }).click();
  await page.getByRole("button", { name: "Buat acak" }).click();
  const password = await page.locator("#new-password").inputValue();
  expect(password.length).toBeGreaterThanOrEqual(10);
  await page.getByRole("button", { name: "Penuh sampai tanggal" }).click();
  await page.getByLabel("Berlaku sampai").fill("2099-06-30");
  await page.getByRole("button", { name: "Buat akun peserta" }).click();
  await expect(page.getByRole("heading", { name: "Akun Rina Lestari sudah siap" })).toBeVisible();
  const [row] = await sql(`SELECT role, to_char("premiumUntil" AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS until FROM "User" WHERE email = $1`, [email.toLowerCase()]);
  expect(row).toEqual({ role: "LEARNER", until: "2099-06-30" });
  await signIn(await (await browser.newContext()).newPage(), email, password);

  // The same address cannot be used twice.
  await page.getByRole("button", { name: "Tambah lagi" }).click();
  await page.getByLabel("Nama", { exact: true }).fill("Rina Kedua");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Tautan undangan" }).click();
  await page.getByRole("button", { name: "Buat akun peserta" }).click();
  await expect(page.locator("[data-toast=error]")).toContainText("sudah terdaftar");
});

test("an invited learner chooses a password once with the link", async ({ page, browser }) => {
  await owner(page, "Pemilik Undangan");
  const email = `undangan${Date.now()}@example.test`;
  await page.goto("/id/admin/learners/new");
  await page.getByLabel("Nama", { exact: true }).fill("Tono Undangan");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Buat akun peserta" }).click();
  await expect(page.getByText("Email belum terkirim")).toBeVisible();
  const link = await page.getByText(/reset-password\?token=/).innerText();
  const learner = await (await browser.newContext()).newPage();
  await learner.goto(link);
  await learner.getByLabel(/[Kk]ata sandi/).first().fill("kata-sandi-tono");
  await learner.locator("form button:not([type=button])").click();
  await expect(learner).toHaveURL(/sign-in/);
  await signIn(learner, email, "kata-sandi-tono");
  const again = await learner.request.post("/api/auth/reset-password", { data: { token: new URL(link).searchParams.get("token"), newPassword: "kata-sandi-lain" }, headers: { origin: new URL(link).origin } });
  expect(again.ok()).toBe(false);
});
