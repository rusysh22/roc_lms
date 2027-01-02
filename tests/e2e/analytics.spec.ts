import { expect, test, type Page } from "@playwright/test";
import ExcelJS from "exceljs";
import { signUp, sql } from "./helpers";

const owner = async (page: Page, name: string) => sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [await signUp(page, name)]);
const ip = () => `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

test("a campaign link is followed from the visit to the lead", async ({ page, browser }) => {
  const campaign = `uji-${Date.now()}`;
  await page.setExtraHTTPHeaders({ "x-test-ip": ip() });
  await page.goto(`/id/pricing?utm_source=ig&utm_medium=story&utm_campaign=${campaign}`);
  await expect.poll(() => sql(`SELECT source, medium, landing, pricing, device FROM "Visit" WHERE campaign = $1`, [campaign])).toEqual([{ source: "instagram", medium: "story", landing: "/pricing", pricing: true, device: "computer" }]);
  const name = `Lead ${campaign}`, email = await signUp(page, name);
  await expect.poll(async () => (await sql(`SELECT origin FROM "User" WHERE email = $1`, [email]))[0].origin).toEqual({ source: "instagram", medium: "story", campaign });
  // No address of a visitor is kept anywhere in the visit.
  expect(JSON.stringify(await sql(`SELECT * FROM "Visit" WHERE campaign = $1`, [campaign]))).not.toContain("10.77.");
  await page.goto("/id/pricing");
  await expect.poll(async () => (await sql(`SELECT "pricingAt" FROM "User" WHERE email = $1`, [email]))[0].pricingAt).not.toBeNull();

  const studio = await (await browser.newContext()).newPage();
  await owner(studio, "Pemilik Analitik");
  const before = await sql(`SELECT COALESCE(SUM(views), 0)::int AS n FROM "Visit" WHERE campaign = $1`, [campaign]);
  await studio.goto("/id/admin/analytics?days=7");
  await expect(studio.getByRole("row", { name: new RegExp(campaign) })).toContainText("Instagram");
  await studio.getByLabel("Nama kampanye").fill("Promo Lebaran 2027");
  await expect(studio.locator("output")).toContainText("utm_source=instagram&utm_medium=post&utm_campaign=promo-lebaran-2027");
  expect(await sql(`SELECT COALESCE(SUM(views), 0)::int AS n FROM "Visit" WHERE campaign = $1`, [campaign])).toEqual(before);

  await studio.getByRole("link", { name: "Calon pembeli" }).click();
  await studio.getByRole("searchbox").fill(name);
  const row = studio.getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("Membuka harga 14 hari ini");
  await expect(row).toContainText(campaign);
  // Without consent there is no way to write to this person from here.
  await expect(row.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  await row.getByRole("button", { name: /Tindak lanjut/ }).click();
  await studio.getByRole("option", { name: "Tertarik" }).click();
  await expect(studio.locator("[data-toast=success]")).toBeVisible();
  expect(await sql(`SELECT "leadStage" FROM "User" WHERE email = $1`, [email])).toEqual([{ leadStage: "interested" }]);

  const names = async () => {
    const r = await studio.request.get(`/api/cms/leads?q=${encodeURIComponent(name)}&contact=any&locale=id`);
    expect(r.ok()).toBe(true);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load((await r.body()) as unknown as ArrayBuffer);
    const out: string[] = [];
    book.worksheets[0].eachRow((x, n) => { if (n > 1) out.push(`${x.getCell(1).text} ${x.getCell(2).text}`); });
    return out;
  };
  expect(await names()).toEqual([]);
  await sql(`UPDATE "User" SET about = '{"contact":true,"phone":"6281200000000","age":"u18"}' WHERE email = $1`, [email]);
  expect(await names()).toEqual([]);
  await sql(`UPDATE "User" SET about = '{"contact":true,"phone":"6281200000000","age":"a25"}' WHERE email = $1`, [email]);
  expect(await names()).toEqual([`${name} 6281200000000`]);
  await studio.reload();
  await expect(row.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /wa\.me\/6281200000000\?text=Halo/);
});

test("the security page sees failed sign-ins, scanners, and learners at the studio door", async ({ page, browser, request }) => {
  const victim = await (await browser.newContext()).newPage();
  const name = `Sasaran ${Date.now()}`, email = await signUp(victim, name);
  expect((await victim.goto("/id/admin/analytics"))?.status()).toBe(404);
  expect((await victim.request.get("/api/cms/leads")).status()).toBe(404);
  const from = { "x-test-ip": ip(), origin: new URL(victim.url()).origin };
  for (let n = 0; n < 2; n++) expect((await request.post("/api/auth/sign-in/email", { data: { email, password: "salah-sekali" }, headers: from })).status()).toBe(401);
  for (const path of ["/wp-login.php", "/.env", "/.git/config"]) expect((await request.get(path, { headers: from })).status(), path).toBe(404);
  const [{ id }] = await sql(`SELECT id FROM "User" WHERE email = $1`, [email]);
  await expect.poll(() => sql(`SELECT kind, SUM(hits)::int AS n FROM "SecurityEvent" WHERE target = $1 GROUP BY 1 ORDER BY 1`, [id])).toEqual([{ kind: "login", n: 2 }, { kind: "studio", n: expect.any(Number) }]);
  const net = `${from["x-test-ip"].split(".").slice(0, 3).join(".")}.*`;
  await expect.poll(async () => (await sql(`SELECT DISTINCT target FROM "SecurityEvent" WHERE kind = 'probe' AND net = $1 ORDER BY 1`, [net])).map((r) => r.target)).toEqual(["env", "git", "wordpress"]);
  expect(JSON.stringify(await sql(`SELECT * FROM "SecurityEvent" WHERE net = $1`, [net]))).not.toContain(from["x-test-ip"]);

  await owner(page, "Pemilik Keamanan");
  await page.goto("/id/admin/analytics/security?kind=login");
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("Gagal masuk");
  await expect(page.getByRole("heading", { name: "Pertahanan situs" })).toBeVisible();
});
