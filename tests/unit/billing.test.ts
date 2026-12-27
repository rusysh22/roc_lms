import { createHmac, generateKeyPairSync, sign } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addPeriod, cleanKey, extend, hasAccess, licenseUntil } from "@/lib/billing";

vi.mock("server-only", () => ({}));
const { activate, canonical, getPlans, signedBy, validate, webhookOk } = await import("@/server/berlanggan");
const { siteShape } = await import("@/server/content-schema");
const now = new Date("2027-01-31T10:00:00Z");
const at = (s: string) => new Date(s);

describe("access", () => {
  it("ends when the period ends, and never without an end", () => {
    expect(hasAccess(null, now)).toBe(false);
    expect(hasAccess({ premiumAt: null, premiumUntil: null }, now)).toBe(false);
    expect(hasAccess({ premiumAt: now, premiumUntil: null }, now)).toBe(true);
    expect(hasAccess({ premiumAt: now, premiumUntil: at("2027-01-31T10:00:01Z") }, now)).toBe(true);
    expect(hasAccess({ premiumAt: now, premiumUntil: now }, now)).toBe(false);
  });
  it("adds calendar months and years", () => {
    expect(addPeriod(now, "monthly").toISOString()).toBe("2027-02-28T10:00:00.000Z");
    expect(addPeriod(at("2027-12-15T00:00:00Z"), "monthly").toISOString()).toBe("2028-01-15T00:00:00.000Z");
    expect(addPeriod(at("2028-02-29T00:00:00Z"), "yearly").toISOString()).toBe("2029-02-28T00:00:00.000Z");
  });
  it("adds to the time that is left, and starts fresh after a gap", () => {
    expect(extend({ premiumAt: now, premiumUntil: at("2027-03-10T00:00:00Z") }, "monthly", now)?.toISOString()).toBe("2027-04-10T00:00:00.000Z");
    expect(extend({ premiumAt: now, premiumUntil: at("2026-03-10T00:00:00Z") }, "yearly", now)?.toISOString()).toBe("2028-01-31T10:00:00.000Z");
    expect(extend({ premiumAt: null }, "once", now)).toBeNull();
    // Nobody loses endless access by paying again.
    expect(extend({ premiumAt: now, premiumUntil: null }, "monthly", now)).toBeNull();
  });
  it("opens for as long as the license allows", () => {
    const l = { status: "active", expiresAt: at("2027-02-10T00:00:00Z"), graceDays: 3 };
    expect(licenseUntil(l, now)?.toISOString()).toBe("2027-02-13T00:00:00.000Z");
    expect(licenseUntil({ ...l, expiresAt: null }, now)).toBeNull();
    expect(licenseUntil({ ...l, status: "grace", expiresAt: at("2027-01-20T00:00:00Z") }, now)?.toISOString()).toBe("2027-02-01T10:00:00.000Z");
    expect(licenseUntil({ ...l, status: "suspended" }, now)).toEqual(now);
  });
  it("reads license keys however they are typed", () => {
    expect(cleanKey(" 7k2m 9qxt 4hrd ")).toBe("7K2M-9QXT-4HRD");
    expect(cleanKey("OK2M-9QXT-4HRL")).toBe("0K2M-9QXT-4HR1");
    for (const bad of ["", "7K2M-9QXT", "7K2M-9QXT-4HRU", "7K2M-9QXT-4HRD-1"]) expect(cleanKey(bad)).toBeNull();
  });
});

describe("Berlanggan client", () => {
  beforeEach(() => { for (const k of ["URL", "PRODUCT_SECRET", "PUBLIC_KEY"]) vi.stubEnv(`BERLANGGAN_${k}`, ""); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  const answer = (...bodies: unknown[]) => {
    const fetch = vi.fn();
    for (const b of bodies) fetch.mockResolvedValueOnce(new Response(JSON.stringify(b)));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  it("signs the same bytes as Python's sorted json.dumps", () => {
    expect(canonical({ b: 1, a: { d: [true, null, "é"], c: "x" } })).toBe('{"a":{"c":"x","d":[true,null,"é"]},"b":1}');
  });
  it("checks webhook signatures on the raw body", () => {
    const raw = '{"event": "license.issued"}';
    const good = `sha256=${createHmac("sha256", "kunci").update(raw).digest("hex")}`;
    expect(webhookOk(raw, good, "kunci")).toBe(true);
    expect(webhookOk(`${raw} `, good, "kunci")).toBe(false);
    expect(webhookOk(raw, good, "lain")).toBe(false);
    expect(webhookOk(raw, null, "kunci")).toBe(false);
  });
  it("refuses unsigned or forged answers once a public key is known", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const raw = Buffer.from(publicKey.export({ format: "jwk" }).x!, "base64url").toString("base64");
    const fetch = answer({ status: "active", token: "a" });
    await activate("u1", "7K2M-9QXT-4HRD");
    const { fingerprint } = JSON.parse(fetch.mock.calls[0][1].body);
    expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
    const entitlement = { status: "active", fingerprint };
    const signature = sign(null, Buffer.from(canonical(entitlement)), privateKey).toString("base64");
    expect(signedBy(raw, entitlement, signature)).toBe(true);
    vi.stubEnv("BERLANGGAN_PUBLIC_KEY", raw);
    answer({ status: "active", token: "a", entitlement, entitlement_signature: signature }, { status: "active", token: "a" }, { status: "active", token: "a", entitlement: { ...entitlement, extra: 1 }, entitlement_signature: signature });
    expect((await activate("u1", "k"))?.status).toBe("active");
    expect(await activate("u1", "k")).toBeNull();
    expect(await activate("u1", "k")).toBeNull();
    // The answer belongs to another learner.
    answer({ status: "active", token: "a", entitlement, entitlement_signature: signature });
    expect(await activate("u2", "k")).toBeNull();
  });
  it("treats a broken connection as no answer, never as a refusal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await validate("u", "k", "t")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status: 502 })));
    expect(await validate("u", "k", "t")).toBeNull();
    expect(await getPlans("produk")).toBeNull();
  });
  it("activates again when only the token is too old", async () => {
    const fetch = answer({ status: "invalid" }, { status: "active", token: "baru" });
    expect(await validate("u", "k", "lama")).toMatchObject({ status: "active", token: "baru" });
    expect(fetch.mock.calls.map((x) => x[0])).toEqual(["https://berlanggan.web.id/v1/validate", "https://berlanggan.web.id/v1/activate"]);
  });
  it("reads public plans and ignores checkout links to other sites", async () => {
    answer([{ id: 1, name: "Bulanan", price: "49000", interval: "monthly", checkout_url: "/checkout/1/" }, { id: 2, name: "Abadi", price: "299000", interval: "one_time", checkout_url: "/checkout/2/" }, { id: 3, name: "Palsu", price: "1", interval: "monthly", checkout_url: "https://jahat.example/" }]);
    expect(await getPlans("produk")).toEqual([{ id: 1, name: "Bulanan", price: 49000, period: "monthly", url: "https://berlanggan.web.id/checkout/1/" }, { id: 2, name: "Abadi", price: 299000, period: "once", url: "https://berlanggan.web.id/checkout/2/" }]);
  });
});

describe("payment settings", () => {
  const site = { price: 99000, priceBefore: 0, whatsapp: "", instructions: "", privacy: { id: "", en: "" }, terms: { id: "", en: "" } };
  const billing = (b: object) => siteShape.safeParse({ ...site, billing: { provider: "manual", period: "once", slug: "", link: "", ...b } });
  it("keeps older settings valid", () => expect(siteShape.safeParse(site).success).toBe(true));
  it("takes the product name out of a pasted address", () => {
    const r = billing({ provider: "berlanggan", slug: "https://berlanggan.web.id/p/excelhack-academy/" });
    expect(r.success && r.data.billing?.slug).toBe("excelhack-academy");
  });
  it("needs a product or a secure link for those providers", () => {
    expect(billing({ provider: "berlanggan" }).success).toBe(false);
    expect(billing({ provider: "berlanggan", slug: "../v1" }).success).toBe(false);
    expect(billing({ provider: "link", link: "javascript:alert(1)" }).success).toBe(false);
    expect(billing({ provider: "link", link: "https://toko.com/bayar" }).success).toBe(true);
  });
});
