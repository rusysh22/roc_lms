import net from "node:net";
import { inflateSync } from "node:zlib";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Order } from "@/generated/prisma/client";
import { invoiceFile, invoiceNo, numberIn, sellerOf } from "@/lib/invoice";
import { nextOrderSort, orderQuery, readOrderFilters } from "@/lib/order-filters";

const { events, orders, site } = vi.hoisted(() => ({ events: [] as Record<string, string>[], orders: new Map<string, unknown>(), site: { instructions: "Transfer ke Bank Contoh", seller: { name: "Toko <Uji>", address: "Jalan Contoh 10", email: "", tax: "" } } }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/catalog", () => ({ getCatalog: async () => ({ site }) }));
vi.mock("@/server/db", () => ({ db: () => ({ order: { findUnique: async ({ where }: { where: { id: string } }) => orders.get(where.id) ?? null }, orderEvent: { create: async ({ data }: { data: Record<string, string> }) => { events.push(data); } } }) }));
const { invoiceMail, invoicePdf, sendInvoice } = await import("@/server/invoice");

const order = (more: Partial<Order> = {}): Order => ({ id: "EHABCD1234", number: 42, userId: "u", amount: 99_000, period: "once", status: "PENDING", createdAt: new Date("2026-11-30T18:00:00Z"), decidedAt: null, decidedById: null, buyerName: "Tari", buyerEmail: "tari@example.test", locale: "id", method: "", reason: "", note: "Rahasia pemilik", ...more }) as Order;
/** The words on the pages. The PDF keeps them compressed, one hexadecimal string per line. */
const words = (pdf: Buffer) => {
  const raw = pdf.toString("latin1");
  return [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map((m) => { try { return inflateSync(Buffer.from(m[1], "latin1")).toString("latin1"); } catch { return ""; } }).join("\n").replace(/<([0-9A-F]+)> Tj/g, (_, h: string) => Buffer.from(h, "hex").toString("latin1"));
};

describe("invoice numbers", () => {
  it("follow the month in Jakarta", () => {
    expect(invoiceNo(order())).toBe("INV/2026/12/00042");
    expect(invoiceFile(order())).toBe("INV-2026-12-00042.pdf");
  });
  it("are found in what someone types", () => {
    for (const q of ["INV/2026/12/00042", "inv-2026-12-00042", "00042", " 42 "]) expect(numberIn(q)).toBe(42);
    for (const q of ["Tari 42", "EH42", "", "12345678901"]) expect(numberIn(q)).toBeNull();
  });
  it("always have a seller", () => expect(sellerOf({}).name).toBe("ExcelHack Academy"));
});

describe("order filters", () => {
  it("survive the address and refuse nonsense", () => {
    const f = readOrderFilters({ q: " tari ", status: "PAID", range: "month", sort: "amount", dir: "asc", page: "3", size: "25" });
    expect(readOrderFilters(Object.fromEntries(new URLSearchParams(orderQuery(f))))).toEqual(f);
    expect(orderQuery(readOrderFilters({ status: "x", page: "-1", size: "9999" }))).toBe("");
  });
  it("turn the order around on the second click", () => {
    const f = readOrderFilters({ page: "4" });
    expect(nextOrderSort(f, "created")).toEqual({ sort: "created", dir: "asc", page: 1 });
    expect(nextOrderSort(f, "buyer").dir).toBe("asc");
  });
});

describe("invoice document", () => {
  it("shows payment steps only while the order waits, and never the private note", async () => {
    const [wait, paid] = [words(await invoicePdf(order())), words(await invoicePdf(order({ status: "PAID", method: "qris", decidedAt: new Date("2026-12-02T03:00:00Z") })))];
    expect(wait).toContain("Transfer ke Bank Contoh");
    expect(paid).not.toContain("Transfer ke Bank Contoh");
    expect(paid).toContain("Lunas pada 2 Desember 2026, QRIS");
    expect(wait + paid).not.toContain("Rahasia");
  });
  it("survives letters the font does not know and very long text", async () => {
    const before = site.instructions;
    site.instructions = Array.from({ length: 70 }, (_, i) => `${i + 1}. Langkah`).join("\n");
    const pdf = await invoicePdf(order({ buyerName: `田中 😀 ${"x".repeat(200)}` }));
    site.instructions = before;
    expect((await PDFDocument.load(pdf)).getPageCount()).toBeGreaterThan(1);
    expect(words(pdf)).toContain("70. Langkah");
  });
  it("escapes names in the email and follows the language of the buyer", async () => {
    const mail = await invoiceMail(order({ buyerName: "<img src=x>", locale: "en" }));
    expect(mail.html).not.toContain("<img");
    expect(mail.html).toContain("&#60;img");
    expect(mail.subject).toBe("Your order invoice INV/2026/12/00042");
    expect(mail.html).not.toMatch(/\{\w+\}/);
  });
});

describe("sending", () => {
  // A mail server small enough for a test. It accepts everything and keeps the last letter.
  let letter = "";
  const server = net.createServer((s) => {
    let data = false, held = "";
    s.write("220 test\r\n");
    s.on("error", () => null);
    s.on("data", (b) => {
      held += b.toString("latin1");
      for (;;) {
        const end = data ? held.indexOf("\r\n.\r\n") : held.indexOf("\r\n");
        if (end < 0) return;
        const part = held.slice(0, end);
        held = held.slice(end + (data ? 5 : 2));
        if (data) { letter = part; data = false; s.write("250 kept\r\n"); }
        else if (/^DATA/i.test(part)) { data = true; s.write("354 go\r\n"); }
        else if (/^QUIT/i.test(part)) s.end("221 bye\r\n");
        else s.write("250 ok\r\n");
      }
    });
  });
  beforeEach(() => { events.length = 0; orders.set("EHABCD1234", order()); });
  afterAll(() => { vi.unstubAllEnvs(); server.close(); });

  it("writes down that email is not set up", async () => {
    vi.stubEnv("SMTP_HOST", ""); vi.stubEnv("SMTP_FROM", ""); vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await sendInvoice("EHABCD1234")).toBe(false);
    expect(events).toMatchObject([{ kind: "unmailed", detail: "setup" }]);
  });
  it("delivers the letter with the PDF through a mail server", async () => {
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    vi.stubEnv("SMTP_HOST", "127.0.0.1"); vi.stubEnv("SMTP_PORT", String((server.address() as net.AddressInfo).port)); vi.stubEnv("SMTP_FROM", "toko@example.test"); vi.stubEnv("SMTP_USER", "");
    expect(await sendInvoice("EHABCD1234", "Pemilik")).toBe(true);
    expect(events).toMatchObject([{ kind: "mailed", detail: "tari@example.test", by: "Pemilik" }]);
    expect(letter).toContain("To: tari@example.test");
    expect(letter).toContain("INV-2026-12-00042.pdf");
    expect(letter).toContain("application/pdf");
  });
});
