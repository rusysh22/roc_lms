import "server-only";
import { createHash, createHmac, createPublicKey, timingSafeEqual, verify } from "node:crypto";
import { z } from "zod";
import type { Period } from "@/lib/billing";

/** Client for the public API of berlanggan.web.id. Contract: https://berlanggan.web.id/docs/developers/ */
const base = () => (process.env.BERLANGGAN_URL || "https://berlanggan.web.id").replace(/\/+$/, "");
export const productPage = (slug: string) => `${base()}/p/${slug}/`;

/** JSON with sorted keys and no spaces, the exact bytes Berlanggan signs. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}
/** Ed25519 check with the raw 32 byte key that Berlanggan hands out in base64. */
export function signedBy(publicKey: string, envelope: unknown, signature: string) {
  try {
    const key = createPublicKey({ format: "jwk", key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(publicKey, "base64").toString("base64url") } });
    return verify(null, Buffer.from(canonical(envelope)), key, Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}
/** Compares the signature with the untouched request body. */
export function webhookOk(raw: string, header: string | null, secret: string) {
  const given = Buffer.from((header ?? "").replace(/^sha256=/, ""));
  const wanted = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

const answerShape = z.object({
  status: z.string(),
  token: z.string().default(""),
  license_expires_at: z.iso.datetime({ offset: true }).nullish(),
  grace_days: z.number().int().min(0).max(60).default(0),
  entitlement: z.record(z.string(), z.unknown()).default({}),
  entitlement_signature: z.string().default(""),
});
export type Answer = { status: string; token: string; expiresAt: Date | null; graceDays: number };

/** One seat per learner. The hash says nothing about who they are. */
const seat = (userId: string) => createHash("sha256").update(`excelhack:${userId}`).digest("hex");

/** Null means no trustworthy answer: the caller keeps what it already knows. */
async function call(path: "activate" | "validate" | "deactivate", userId: string, key: string, token?: string): Promise<Answer | null> {
  const secret = process.env.BERLANGGAN_PRODUCT_SECRET;
  const fingerprint = seat(userId);
  try {
    const res = await fetch(`${base()}/v1/${path}`, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(7000),
      headers: { "content-type": "application/json", ...(secret && { "x-berlanggan-secret": secret }) },
      body: JSON.stringify({ license_key: key, fingerprint, ...(token !== undefined && { token }) }),
    });
    if (!res.ok) return null;
    const a = answerShape.parse(await res.json());
    const live = a.status === "active" || a.status === "grace";
    const publicKey = process.env.BERLANGGAN_PUBLIC_KEY;
    // A claim that opens access must be signed for this very learner once a public key is known.
    if (live && publicKey && !(signedBy(publicKey, a.entitlement, a.entitlement_signature) && a.entitlement.fingerprint === fingerprint && a.entitlement.status === a.status)) {
      console.error("Berlanggan answer refused: the signature does not match BERLANGGAN_PUBLIC_KEY");
      return null;
    }
    return { status: a.status, token: a.token, expiresAt: a.license_expires_at ? new Date(a.license_expires_at) : null, graceDays: a.grace_days };
  } catch (e) {
    console.error(`Berlanggan ${path} failed: ${e instanceof Error ? e.message : "unknown"}`);
    return null;
  }
}
export const activate = (userId: string, key: string) => call("activate", userId, key);
export const deactivate = (userId: string, key: string) => call("deactivate", userId, key);
/** A token that is too old is refused as invalid, so the same seat is activated once more before that is believed. */
export async function validate(userId: string, key: string, token: string) {
  const a = await call("validate", userId, key, token);
  return a?.status === "invalid" ? activate(userId, key) : a;
}

export type Plan = { id: number; name: string; price: number; period: Period; url: string };
const plansShape = z.array(z.object({ id: z.number(), name: z.string(), price: z.coerce.number(), interval: z.string(), checkout_url: z.string() }));
/** Public plans of the product, refreshed every ten minutes. Null when Berlanggan cannot be reached or does not know the product. */
export async function getPlans(slug: string, fresh = false): Promise<Plan[] | null> {
  if (!slug) return null;
  try {
    const res = await fetch(`${base()}/v1/catalog/products/${encodeURIComponent(slug)}/plans`, { signal: AbortSignal.timeout(5000), ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 600 } }) });
    if (!res.ok) return null;
    return plansShape.parse(await res.json()).flatMap((p) => {
      const url = new URL(p.checkout_url, base());
      if (url.origin !== new URL(base()).origin) return [];
      return [{ id: p.id, name: p.name, price: p.price, period: p.interval === "monthly" || p.interval === "yearly" ? p.interval : "once" as const, url: url.href }];
    });
  } catch {
    return null;
  }
}
