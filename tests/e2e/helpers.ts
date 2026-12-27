import { expect, type Page } from "@playwright/test";
import "dotenv/config";
import pg from "pg";

export async function signUp(page: Page, name = "Tari Puspita") {
  const email = `t${Date.now()}${Math.floor(Math.random() * 1e6)}@example.test`;
  // Sign-up is limited per address, so every test gets its own.
  await page.setExtraHTTPHeaders({ "x-test-ip": `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250) + 1).join(".")}` });
  await page.goto("/id/sign-up");
  await page.getByLabel("Nama").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Kata sandi/).fill("rahasia-panjang");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await expect(page).toHaveURL(/\/id\/welcome/);
  return email;
}
/** The owner opens an order and accepts its payment. */
export async function acceptOrder(owner: Page, code: string) {
  await owner.goto(`/id/admin/orders/${code}`);
  await owner.getByRole("button", { name: "Terima pembayaran" }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Terima pembayaran" }).click();
  await expect(owner.locator("[data-toast=success]")).toBeVisible();
}
export async function sql(text: string, values: unknown[] = []) {
  const client = new pg.Client(process.env.DATABASE_URL);
  await client.connect();
  try {
    return (await client.query(text, values)).rows;
  } finally {
    await client.end();
  }
}
export const cell = (page: Page, id: string) => page.locator(`[data-cell="${id}"]`);
/** Selects a cell with the mouse and types straight into the grid. */
export async function typeInto(page: Page, id: string, text: string) {
  await cell(page, id).click();
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
}
export const checkButton = (page: Page) => page.getByRole("button", { name: "Periksa jawaban" });
