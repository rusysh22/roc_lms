import { expect, test, type Page } from "@playwright/test";
import { signUp, sql } from "./helpers";

const asOwner = async (page: Page) => { const email = await signUp(page, "Pemilik Uji"); await sql(`UPDATE "User" SET role = 'ADMIN' WHERE email = $1`, [email]); return email; };
const saved = (page: Page) => expect(page.locator("[data-toast=success]").first()).toBeVisible();

test("a milestone certificate is issued, downloaded, renamed, and revoked", async ({ page, browser }) => {
  const email = await signUp(page, "Sinta Teladan");
  const [{ id }] = await sql(`SELECT id FROM "User" WHERE email = $1`, [email]);
  await page.goto("/id/progress");
  const box = page.locator("#certificates");
  await expect(box.getByText("Sertifikat pertamamu akan tampil di sini")).toBeVisible();
  await expect(box.getByRole("button", { name: "Terbitkan sertifikat" })).toHaveCount(0);

  // Everything free and paid is done, as if the certificate was added later.
  await sql(`INSERT INTO "PracticeProgress" ("userId", "exerciseId", "solvedAt", "updatedAt") SELECT $1, id, now(), now() FROM "Exercise" WHERE status = 'PUBLISHED'`, [id]);
  await sql(`INSERT INTO "LessonProgress" ("userId", "lessonKey") SELECT $1, c.slug || '/' || (l->>'slug') FROM "Course" c, jsonb_array_elements(c.data->'modules') m, jsonb_array_elements(m->'lessons') l WHERE c.status = 'PUBLISHED' AND l->>'type' <> 'practice' ON CONFLICT DO NOTHING`, [id]);
  await page.reload();
  await box.getByRole("button", { name: "Terbitkan sertifikat" }).first().click();
  await expect(page.getByText("Sertifikatmu sudah terbit. Selamat!")).toBeVisible();
  const [mine] = await sql(`SELECT code, number, data FROM "Certificate" WHERE "userId" = $1 AND "courseSlug" = 'program:master'`, [id]);
  expect(mine.data.tier).toBe("black");
  const again = await sql(`SELECT count(*)::int n, count(DISTINCT number)::int d FROM "Certificate" WHERE "userId" = $1`, [id]);
  expect(again[0].n).toBe(again[0].d);

  await page.goto(`/id/certificate/${mine.code}`);
  await expect(page.getByText("Sertifikat ini asli")).toBeVisible();
  await expect(page.getByRole("link", { name: "Tambahkan ke LinkedIn" })).toBeVisible();
  const pdf = await page.request.get(`/api/certificates/${mine.code}?locale=id`);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.locator("[data-trace]")).toContainText("EXCELHACK ACADEMY EHA/");
  expect((await page.request.get("/api/certificates/TIDAKADA")).status()).toBe(404);

  const owner = await (await browser.newContext()).newPage();
  await asOwner(owner);
  await owner.goto(`/id/admin/certificates?q=${mine.number}`);
  const row = owner.getByRole("row", { name: /Master Excel/ });
  await row.getByRole("button", { name: /^Nama di sertifikat/ }).click();
  await owner.getByRole("dialog").getByLabel("Nama di sertifikat", { exact: true }).last().fill("Sinta Teladan, S.E.");
  await owner.getByRole("dialog").getByRole("button", { name: "Simpan" }).click();
  await expect(row).toContainText("Sinta Teladan, S.E.");
  await row.getByRole("button", { name: /^Cabut sertifikat/ }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Cabut sertifikat" }).click();
  await expect(row).toContainText("Dicabut");
  await page.reload();
  await expect(page.getByText("sudah dicabut")).toBeVisible();
  expect((await page.request.get(`/api/certificates/${mine.code}`)).status()).toBe(410);
});

test("the owner signs, and warns when a goal is out of reach", async ({ page }) => {
  await asOwner(page);
  await page.goto("/id/admin/certificates/setup");
  const canvas = page.getByRole("img", { name: "Tanda tangan" });
  await canvas.scrollIntoViewIfNeeded();
  const pad = (await canvas.boundingBox())!;
  await page.mouse.move(pad.x + 40, pad.y + 60);
  await page.mouse.down();
  for (const [x, y] of [[80, 20], [120, 70], [170, 30], [230, 60]]) await page.mouse.move(pad.x + x, pad.y + y, { steps: 4 });
  await page.mouse.up();
  await page.getByLabel("Nama", { exact: true }).fill("Dewi Uji");
  await page.getByLabel("Syarat: Kursus ditamatkan").first().fill("999");
  await expect(page.getByText("belum bisa dicapai")).toBeVisible();
  await page.getByLabel("Syarat: Kursus ditamatkan").first().fill("3");
  await expect(page.getByText("belum bisa dicapai")).toHaveCount(0);
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await saved(page);
  const [{ data }] = await sql(`SELECT data FROM "Site" WHERE id = 1`);
  expect(data.signer.name).toBe("Dewi Uji");
  expect(data.signer.sign).toMatch(/^M[\d. ]+L/);
  // The settings page has to leave this part alone.
  await page.goto("/id/admin/settings");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await saved(page);
  expect((await sql(`SELECT data FROM "Site" WHERE id = 1`))[0].data.signer.name).toBe("Dewi Uji");
});

test("a webinar goes from draft to schedule to recording, and keeps its room private", async ({ page, browser }) => {
  await asOwner(page);
  const name = `Bedah laporan ${Date.now()}`;
  await page.goto("/id/admin/content");
  await page.getByRole("button", { name: "Sesi langsung" }).click();
  await page.getByLabel("Judul konten").fill(name);
  await page.getByRole("button", { name: "Buat" }).click();
  await expect(page).toHaveURL(/admin\/content\/bedah/);
  const slug = page.url().split("/").pop()!;
  await page.getByRole("switch", { name: "Tayang" }).click();
  await expect(page.locator("[data-toast=error]")).toContainText("Isi jadwal atau tautan video");
  await page.getByLabel("Tanggal dan jam (WIB)").fill("2030-05-04T19:30");
  await page.getByLabel(/^Tautan sesi langsung/).fill("https://zoom.us/j/rahasia-ruang");
  await page.getByRole("switch", { name: "Tayang" }).click();
  await saved(page);

  const guest = await (await browser.newContext()).newPage();
  for (const at of [`content/${slug}`, "content"]) {
    const res = await guest.goto(`/id/${at}`);
    expect(await res!.text()).not.toContain("rahasia-ruang");
    await expect(guest.getByText(name).first()).toBeVisible();
  }
  expect(await (await guest.request.get(`/api/talks/${slug}`)).text()).not.toContain("rahasia-ruang");
  await page.goto(`/id/content/${slug}`);
  await expect(page.getByText("Sabtu, 4 Mei, 19.30 WIB")).toBeVisible();
  await expect(page.getByRole("link", { name: "Gabung sesi" })).toHaveAttribute("href", "https://zoom.us/j/rahasia-ruang");
  expect(await (await page.request.get(`/api/talks/${slug}`)).text()).toContain("DTSTART:20300504T123000Z");

  await page.goto(`/id/admin/content/${slug}`);
  await page.getByLabel("Tanggal dan jam (WIB)").fill("2026-01-04T19:30");
  await page.getByLabel(/^Tautan rekaman/).fill("https://youtu.be/aqz-KE-bpKQ");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await saved(page);
  expect(await (await guest.goto(`/id/content/${slug}`))!.text()).not.toContain("aqz-KE-bpKQ");
  await expect(guest.getByRole("link", { name: "Masuk untuk membuka" })).toHaveAttribute("href", new RegExp(`next=.*${slug}`));
  await page.goto(`/id/content/${slug}`);
  await page.getByRole("button", { name: `Putar video: ${name}` }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/aqz-KE-bpKQ/);
});

test("the owner adds a video in an own category, and learners watch and like it", async ({ page, browser }) => {
  await asOwner(page);
  const name = `Trik uji ${Date.now()}`;
  const group = `Tutorial ${Date.now()}`;
  await page.goto("/id/admin/content");
  await page.getByLabel("Tautan YouTube").fill("bukan video");
  await page.getByLabel("Judul konten").fill(name);
  await page.getByRole("button", { name: "Buat" }).click();
  await expect(page.locator("[data-toast=error]")).toContainText("belum dikenali");
  await page.getByLabel("Tautan YouTube").fill("https://youtu.be/aqz-KE-bpKQ");
  await page.getByRole("button", { name: "Buat" }).click();
  await expect(page).toHaveURL(/admin\/content\/trik-uji/);
  const slug = page.url().split("/").pop()!;

  await page.getByRole("button", { name: "Atur kategori" }).click();
  const box = page.getByRole("dialog", { name: "Atur kategori" });
  await box.getByRole("button", { name: "Tambah kategori" }).click();
  await box.getByLabel(/^Kategori \d+$/).last().fill(group);
  await box.getByRole("button", { name: "Simpan" }).click();
  await expect(box).toBeHidden();
  await page.getByRole("button", { name: /^Kategori / }).click();
  await page.getByRole("option", { name: group }).click();
  await page.getByRole("switch", { name: "Tayang" }).click();
  await expect.poll(async () => (await sql(`SELECT status FROM "Talk" WHERE slug = $1`, [slug]))[0].status).toBe("PUBLISHED");

  // A guest sees the card without the code of the video, and is asked to sign in.
  const guest = await (await browser.newContext()).newPage();
  expect(await (await guest.goto("/id/content"))!.text()).not.toContain("aqz-KE-bpKQ");
  const card = guest.getByRole("article").filter({ hasText: name });
  await expect(card).toContainText(group);
  await card.getByRole("button", { name: /^Suka/ }).click();
  await expect(guest).toHaveURL(/sign-in\?next=/);

  await page.goto(`/id/content/${slug}`);
  await page.getByRole("button", { name: `Suka: ${name}` }).click();
  await expect(page.getByRole("button", { name: `Suka: ${name}, 1 suka` })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: new RegExp(`^Putar video: ${name}`) }).click();
  await expect(page.locator("iframe")).toBeVisible();
  const numbers = () => sql(`SELECT views, (SELECT COUNT(*)::int FROM "TalkLike" k WHERE k.slug = t.slug) likes FROM "Talk" t WHERE slug = $1`, [slug]).then((r) => r[0]);
  await expect.poll(numbers).toEqual({ views: 1, likes: 1 });
  // The same browser counts once a day.
  await page.reload();
  await expect(page.getByText("1 kali ditonton", { exact: true }).first()).toBeAttached();
  await page.getByRole("button", { name: new RegExp(`^Putar video: ${name}`) }).click();
  await expect(page.locator("iframe")).toBeVisible();
  await page.getByRole("button", { name: `Suka: ${name}` }).click();
  await expect.poll(numbers).toEqual({ views: 1, likes: 0 });
});

test("community links are recognised, saved, and closed to guests", async ({ page, browser }) => {
  await asOwner(page);
  // Groups of an earlier run would stand beside the new one.
  await sql(`UPDATE "Site" SET data = data - 'community', version = version + 1 WHERE id = 1`);
  await page.goto("/id/admin/community");
  await page.getByRole("button", { name: "Tambah grup" }).click();
  await page.getByLabel(/^Tautan undangan/).last().fill("https://chat.whatsapp.com/undangan-rahasia");
  await expect(page.getByRole("button", { name: "Platform WhatsApp" })).toBeVisible();
  await page.getByLabel("Nama grup atau saluran").fill("Grup Uji Belajar");
  await page.getByRole("button", { name: "Yang sudah masuk" }).click();
  // A short link hides the place, so the owner chooses it.
  await page.getByRole("button", { name: "Tambah grup" }).click();
  await page.getByLabel(/^Tautan undangan/).last().fill("https://bit.ly/kanal-uji");
  await page.getByRole("button", { name: "Platform Situs lain" }).click();
  await page.getByRole("option", { name: "Telegram" }).click();
  await page.getByLabel("Nama grup atau saluran").last().fill("Kanal Uji Pendek");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await saved(page);
  await page.goto("/id/community");
  await expect(page.getByRole("link", { name: /Grup Uji Belajar/ })).toHaveAttribute("href", "https://chat.whatsapp.com/undangan-rahasia");
  await expect(page.getByRole("link", { name: /Telegram.*Kanal Uji Pendek/ })).toHaveAttribute("href", "https://bit.ly/kanal-uji");
  const guest = await (await browser.newContext()).newPage();
  expect(await (await guest.goto("/id/community"))!.text()).not.toContain("undangan-rahasia");
  await expect(guest.getByRole("link", { name: /Grup Uji Belajar.*Masuk dulu/ })).toHaveAttribute("href", /sign-in\?next=/);
});

test("anyone checks a certificate by code, or by number together with the name", async ({ page, browser }) => {
  const email = await signUp(page, "Tono Pemegang");
  const code = `UJI${Date.now().toString(36).toUpperCase()}`;
  const [{ number, no }] = await sql(`INSERT INTO "Certificate" (code, "userId", "courseSlug", name) SELECT $1, id, 'excel-dari-nol', name FROM "User" WHERE email = $2 RETURNING number, to_char("issuedAt" + interval '7 hours', '"EHA/"YYYY/MM/') || lpad(number::text, 5, '0') no`, [code, email]);
  expect(number).toBeGreaterThan(0);
  const guest = await (await browser.newContext()).newPage();
  await guest.goto("/certificate");
  await expect(guest).toHaveURL(/\/id\/certificate$/);
  const field = guest.getByLabel(/^Kode atau nomor/);
  const check = guest.getByRole("button", { name: "Periksa" });
  await field.fill("TIDAKADA99");
  await check.click();
  await expect(guest.getByText("Tidak ditemukan")).toBeVisible();
  await field.fill(no);
  await guest.getByLabel(/^Nama pemegang/).fill("Orang Lain");
  await check.click();
  await expect(guest.getByText("Tidak ditemukan")).toBeVisible();
  await guest.getByLabel(/^Nama pemegang/).fill(" tono  pemegang ");
  await check.click();
  await expect(guest.getByText("Sertifikat ini asli")).toBeVisible();
  // A visitor sees the page with its watermark, never the clean PDF.
  await expect(guest.locator("[data-trace]")).toHaveCount(1);
  await expect(guest.getByRole("link", { name: "Unduh PDF" })).toHaveCount(0);
  expect((await guest.request.get(`/api/certificates/${code}`)).status()).toBe(403);
  expect((await page.request.get(`/api/certificates/${code}`)).status()).toBe(200);
  await guest.getByRole("link", { name: "Cek sertifikat lain" }).click();
  await field.fill(code.toLowerCase());
  await check.click();
  await expect(guest).toHaveURL(new RegExp(code));
});

test("the menu says when a session is live, and old addresses still work", async ({ page }) => {
  const slug = `live-${Date.now()}`;
  const data = { slug, kind: "sharing", title: { id: "Sesi langsung uji", en: "Live test" }, summary: { id: "", en: "" }, about: { id: "", en: "" }, speaker: "", role: { id: "", en: "" }, color: "red", start: new Date(Date.now() - 60_000).toISOString(), minutes: 30, who: "all", join: "https://example.com/ruang", youtubeId: "" };
  await sql(`INSERT INTO "Talk" (slug, status, data, "updatedAt") VALUES ($1, 'PUBLISHED', $2, now())`, [slug, data]);
  await sql(`UPDATE "Site" SET version = version + 1 WHERE id = 1`);
  try {
    await page.goto("/id/functions");
    await expect(page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: /Konten.*Live/ })).toBeVisible();
    await page.goto(`/id/webinars/${slug}`);
    await expect(page).toHaveURL(new RegExp(`/id/content/${slug}`));
    await expect(page.getByRole("link", { name: "Gabung sesi" })).toBeVisible();
  } finally {
    await sql(`DELETE FROM "Talk" WHERE slug = $1`, [slug]);
    await sql(`UPDATE "Site" SET version = version + 1 WHERE id = 1`);
  }
});
