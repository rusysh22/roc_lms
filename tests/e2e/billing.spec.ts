import { expect, test, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import { signUp, sql } from "./helpers";

/** Stands in for berlanggan.web.id. The app under test is started with BERLANGGAN_URL pointing here. */
const PORT = 3499;
const SECRET = "webhook-tests-only";
type License = { status: string; expires: string | null };
const licenses = new Map<string, License>();
let server: Server;
const days = (n: number) => new Date(Date.now() + n * 86400_000).toISOString();
const newKey = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => "23456789ABCDEFGH"[Math.floor(Math.random() * 16)]).join("")).join("-");

test.describe.configure({ mode: "serial" });
let before: { data: object };
test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    let raw = "";
    for await (const part of req) raw += part;
    res.setHeader("content-type", "application/json");
    if (req.url === "/v1/catalog/products/excelhack-uji/plans")
      return res.end(JSON.stringify([{ id: 7, name: "Paket Bulanan", price: "49000", interval: "monthly", checkout_url: "/checkout/7/" }, { id: 8, name: "Paket Tahunan", price: "399000", interval: "yearly", checkout_url: "/checkout/8/" }]));
    if (req.method !== "POST") return res.writeHead(404).end("{}");
    const l = licenses.get(JSON.parse(raw).license_key);
    res.end(JSON.stringify(l ? { status: l.status, token: "token", license_expires_at: l.expires, grace_days: 3 } : { status: "invalid" }));
  });
  await new Promise<void>((done) => server.listen(PORT, "127.0.0.1", done));
  [before] = await sql(`SELECT data FROM "Site" WHERE id = 1`);
});
const billing = (b: object) => sql(`UPDATE "Site" SET version = version + 1, data = data || jsonb_build_object('billing', $1::jsonb) WHERE id = 1`, [JSON.stringify({ provider: "manual", period: "once", slug: "", link: "", ...b })]);
test.afterAll(async () => {
  await sql(`UPDATE "Site" SET version = version + 1, data = $1 WHERE id = 1`, [JSON.stringify(before.data)]);
  await new Promise((done) => server.close(done));
});
const hook = (page: Page, event: string, key: string, email: string, secret = SECRET) => {
  const data = JSON.stringify({ event, order_public_id: "ord_uji", customer_email: email, license_key: key, plan: "Paket Bulanan", license_expires_at: days(30), entitlements: {}, seat_limit: 1 });
  return page.request.post("/api/webhooks/berlanggan", { data, headers: { "content-type": "application/json", "x-berlanggan-signature": `sha256=${createHmac("sha256", secret).update(data).digest("hex")}` } });
};
/** An exercise from the paid part says whether full access is open. */
async function expectAccess(page: Page, open: boolean) {
  await page.goto("/id/practice/diskon-absolut");
  await expect(open ? page.getByRole("button", { name: "Periksa jawaban" }) : page.getByText("Soal ini bagian dari akses penuh")).toBeVisible();
}

test("owner connects Berlanggan, a learner buys, enters the key, and the webhook closes and opens access", async ({ page, browser }) => {
  const owner = await signUp(page, "Pemilik Langganan");
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [owner]);
  await page.goto("/id/admin/settings");
  await page.getByRole("button", { name: "Berlanggan", exact: true }).click();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator("[data-toast=error]")).toContainText("nama produk Berlanggan");
  await page.getByLabel("Nama produk").fill("tidak-ada");
  await page.getByRole("button", { name: "Cek produk" }).click();
  await expect(page.getByText("Produk tidak ditemukan")).toBeVisible();
  await page.getByLabel("Nama produk").fill("https://berlanggan.web.id/p/excelhack-uji/");
  await page.getByRole("button", { name: "Cek produk" }).click();
  await expect(page.getByText("2 paket ditemukan")).toBeVisible();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator("[data-toast=success]")).toContainText("Tersimpan");
  await expect(page.getByLabel("Nama produk")).toHaveValue("excelhack-uji");

  const learner = await (await browser.newContext()).newPage();
  await learner.goto("/id/pricing");
  await expect(learner.getByText("Rp49.000 per bulan")).toBeVisible();
  await expect(learner.getByRole("link", { name: "Pilih Paket Bulanan" })).toHaveAttribute("href", /sign-up/);
  const email = await signUp(learner, "Peserta Langganan");
  await learner.goto("/id/pricing");
  await expect(learner.getByRole("link", { name: "Pilih Paket Tahunan" })).toHaveAttribute("href", `http://127.0.0.1:${PORT}/checkout/8/`);
  await expectAccess(learner, false);

  await learner.goto("/id/pricing");
  await learner.getByRole("link", { name: /Masukkan kode lisensi/ }).click();
  const key = newKey();
  await learner.getByLabel("Kode lisensi").fill(key);
  await learner.getByRole("button", { name: "Aktifkan" }).click();
  await expect(learner.locator("#license-bad")).toContainText("tidak dikenali");
  licenses.set(key, { status: "active", expires: days(30) });
  await learner.getByLabel("Kode lisensi").fill(key.toLowerCase().replaceAll("-", " "));
  await learner.getByRole("button", { name: "Aktifkan" }).click();
  await expect(learner.locator("[data-toast=success]")).toContainText("Akses penuh terbuka");
  await expect(learner.getByText(`Kode berakhiran ${key.slice(-4)}`)).toBeVisible();
  // The full key and the token stay on the server.
  expect(await learner.content()).not.toContain(key);
  await expectAccess(learner, true);

  expect((await hook(learner, "license.suspended", key, email, "salah")).status()).toBe(401);
  // A forged or early message changes nothing while Berlanggan still says active.
  expect((await hook(learner, "license.suspended", key, email)).status()).toBe(200);
  await expectAccess(learner, true);
  licenses.set(key, { status: "suspended", expires: days(30) });
  expect((await hook(learner, "license.suspended", key, email)).status()).toBe(200);
  await expectAccess(learner, false);
  await learner.goto("/id/settings#access");
  await expect(learner.getByText("Ditangguhkan")).toBeVisible();
  licenses.set(key, { status: "active", expires: days(60) });
  await learner.getByRole("button", { name: "Periksa lagi" }).click();
  await expect(learner.locator("[data-toast=success]")).toContainText("Aktif");
  await expectAccess(learner, true);
});

test("a purchase opens access by itself, but only for a confirmed email", async ({ page }) => {
  await billing({ provider: "berlanggan", slug: "excelhack-uji" });
  const email = await signUp(page, "Peserta Otomatis");
  const key = newKey();
  licenses.set(key, { status: "active", expires: null });
  await sql(`UPDATE "User" SET "emailVerified" = false WHERE email = $1`, [email]);
  expect((await hook(page, "license.issued", key, email)).status()).toBe(200);
  await expectAccess(page, false);
  await sql(`UPDATE "User" SET "emailVerified" = true WHERE email = $1`, [email]);
  for (let i = 0; i < 2; i++) expect((await hook(page, "license.issued", key, email.toUpperCase())).status()).toBe(200);
  await page.goto("/id/settings#access");
  await expect(page.getByText("Berlaku selamanya")).toBeVisible();
  // Losing the license never takes away what the owner gave.
  await sql(`UPDATE "User" SET "byLicense" = false WHERE email = $1`, [email]);
  licenses.set(key, { status: "revoked", expires: null });
  await hook(page, "license.suspended", key, email);
  await expectAccess(page, true);
});

test("monthly access through another payment link ends, reminds, and renews", async ({ page, browser }) => {
  await billing({ provider: "link", period: "monthly", link: "https://toko.example/bayar" });
  const owner = await (await browser.newContext()).newPage();
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(owner, "Pemilik Bulanan")]);
  const email = await signUp(page, "Peserta Bulanan");
  const order = async (button: string) => {
    await page.goto("/id/pricing");
    await expect(page.getByText("per bulan")).toBeVisible();
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("link", { name: "Bayar sekarang" })).toHaveAttribute("href", "https://toko.example/bayar");
    const code = page.url().split("/").at(-1)!;
    await owner.goto("/id/admin/orders");
    await owner.getByRole("listitem").filter({ hasText: code }).getByRole("button", { name: "Konfirmasi" }).click();
    await owner.getByRole("dialog").getByRole("button", { name: "Konfirmasi" }).click();
    await expect(owner.locator("[data-toast=success]")).toBeVisible();
  };
  const left = async () => (await sql(`SELECT extract(epoch FROM "premiumUntil" - now()) / 86400 AS n FROM "User" WHERE email = $1`, [email]))[0].n as number;
  await order("Beli akses penuh");
  expect(Number(await left())).toBeGreaterThan(27);
  await expectAccess(page, true);
  await sql(`UPDATE "User" SET "premiumUntil" = now() + interval '3 days' WHERE email = $1`, [email]);
  await page.goto("/id/dashboard");
  await expect(page.getByText("Akses penuhmu berakhir")).toBeVisible();
  await order("Perpanjang");
  expect(Number(await left())).toBeGreaterThan(30);
  await sql(`UPDATE "User" SET "premiumUntil" = now() - interval '1 day' WHERE email = $1`, [email]);
  await expectAccess(page, false);
  await page.goto("/id/dashboard");
  await expect(page.getByText("Akses penuhmu sudah berakhir")).toBeVisible();
});

test("owner dresses the sidebar, and only learners see it", async ({ page }) => {
  await billing({});
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(page, "Pemilik Suasana")]);
  const side = page.locator("aside");
  const save = async () => {
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.locator("[data-toast=success]")).toContainText("Tersimpan");
  };
  await page.goto("/id/admin/settings");
  await page.getByRole("button", { name: "Pilih satu" }).click();
  await page.getByText("Musim semi", { exact: true }).click();
  await save();
  await expect(side).not.toHaveAttribute("data-season", /./);
  await page.goto("/id/dashboard");
  await expect(side).toHaveAttribute("data-season", "spring");
  await expect(side).toContainText("Halo, musim semi");
  await page.goto("/id/admin/settings");
  await page.getByRole("button", { name: "Ikuti kalender" }).click();
  await page.getByRole("button", { name: "Tambah momen" }).click();
  await page.getByLabel("Ucapan").fill("Ulang tahun ExcelHack");
  await page.getByLabel("Selesai").fill("2020-01-01");
  await expect(page.getByLabel("Mulai")).toHaveValue(/^20/);
  await page.getByLabel("Selesai").fill(await page.getByLabel("Mulai").inputValue());
  await save();
  await page.goto("/id/dashboard");
  await expect(side).toContainText("Ulang tahun ExcelHack");
  await page.goto("/id/admin/settings");
  await page.getByRole("button", { name: "Mati", exact: true }).click();
  await save();
  await page.goto("/id/dashboard");
  await expect(side).not.toHaveAttribute("data-season", /./);
});

test("one language: the switch disappears and old links move over", async ({ page, browser }) => {
  await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(page, "Pemilik Bahasa")]);
  const choose = async (name: string) => {
    await page.goto("/id/admin/settings");
    const saved = page.waitForEvent("load");
    await page.locator("#languages").getByRole("button", { name }).click();
    await page.getByRole("button", { name: "Simpan" }).click();
    await saved;
  };
  const guest = await (await browser.newContext()).newPage();
  await guest.goto("/en/courses?topic=basic");
  await expect(guest).toHaveURL(/\/en\/courses/);
  await expect(guest.getByRole("group", { name: "Language" }).first()).toBeVisible();
  await choose("Indonesia");
  await guest.goto("/en/courses?topic=basic");
  await expect(guest).toHaveURL(/\/id\/courses\?topic=basic$/);
  await expect(guest.getByRole("group", { name: "Bahasa" })).toHaveCount(0);
  await choose("Dua bahasa");
  await guest.goto("/en/courses");
  await expect(guest).toHaveURL(/\/en\/courses$/);
});
